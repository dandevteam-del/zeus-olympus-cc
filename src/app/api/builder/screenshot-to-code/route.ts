import { NextRequest, NextResponse } from 'next/server'
import { parseArtifacts, type ParsedArtifact } from '@/lib/builder/artifact-parser'
import {
  SCREENSHOT_TO_CODE_SYSTEM_PROMPT,
  SCREENSHOT_ANALYSIS_PROMPT,
} from '@/lib/builder/screenshot-system-prompt'

export const maxDuration = 120

// ─── Types ──────────────────────────────────────────────────────────────────

interface ScreenshotRequest {
  imageUrl?: string         // URL to screenshot image
  imageBase64?: string      // Base64-encoded image (raw or data URI)
  description?: string      // Optional description of what's in the screenshot
  targetUrl?: string        // Optional: URL to screenshot (best-effort capture)
  stream?: boolean          // Stream response via SSE
  mode?: 'convert' | 'analyze'  // convert = generate code, analyze = extract design spec
}

interface ScreenshotResult {
  artifacts: ParsedArtifact[]
  rawResponse: string
  usage?: { promptTokens: number; completionTokens: number }
}

// ─── Constants ──────────────────────────────────────────────────────────────

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || ''
const MODEL = 'claude-sonnet-4-20250514'
const MAX_IMAGE_SIZE = 20 * 1024 * 1024 // 20MB — Anthropic vision limit
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

// ─── Route Handler ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''

    let body: ScreenshotRequest
    let resolvedBase64: string | undefined
    let resolvedMediaType: string | undefined
    let resolvedImageUrl: string | undefined

    // ── Parse input (multipart/form-data or JSON) ────────────────────────

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      body = {
        description: formData.get('description')?.toString() || undefined,
        targetUrl: formData.get('targetUrl')?.toString() || undefined,
        stream: formData.get('stream')?.toString() === 'true',
        mode: (formData.get('mode')?.toString() as 'convert' | 'analyze') || undefined,
      }

      const imageFile = formData.get('image')
      const imageUrlField = formData.get('imageUrl')?.toString()

      if (imageFile && imageFile instanceof File) {
        if (!ALLOWED_MIME_TYPES.includes(imageFile.type)) {
          return NextResponse.json(
            { error: `Unsupported image type: ${imageFile.type}. Supported: ${ALLOWED_MIME_TYPES.join(', ')}` },
            { status: 400 },
          )
        }
        if (imageFile.size > MAX_IMAGE_SIZE) {
          return NextResponse.json(
            { error: `Image exceeds 20MB limit (${(imageFile.size / 1024 / 1024).toFixed(1)}MB)` },
            { status: 400 },
          )
        }
        const arrayBuffer = await imageFile.arrayBuffer()
        resolvedBase64 = Buffer.from(arrayBuffer).toString('base64')
        resolvedMediaType = imageFile.type
      } else if (imageUrlField) {
        resolvedImageUrl = imageUrlField
      }
    } else {
      body = await req.json()
      resolvedImageUrl = body.imageUrl

      if (body.imageBase64) {
        if (body.imageBase64.startsWith('data:')) {
          const match = body.imageBase64.match(/^data:(image\/[^;]+);base64,(.+)$/)
          if (!match) {
            return NextResponse.json({ error: 'Invalid data URI format' }, { status: 400 })
          }
          resolvedMediaType = match[1]
          resolvedBase64 = match[2]
        } else {
          resolvedBase64 = body.imageBase64
          resolvedMediaType = 'image/png'
        }
      }
    }

    const { description, targetUrl, stream, mode } = body

    // ── Validate inputs ──────────────────────────────────────────────────

    if (!resolvedImageUrl && !resolvedBase64 && !targetUrl) {
      return NextResponse.json(
        { error: 'One of imageUrl, imageBase64, or targetUrl is required' },
        { status: 400 },
      )
    }

    if (!ANTHROPIC_KEY) {
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY not configured' },
        { status: 500 },
      )
    }

    // ── Resolve image to Anthropic vision content block ──────────────────

    const imageContent = await buildImageContent({
      imageUrl: resolvedImageUrl,
      imageBase64: resolvedBase64,
      imageMediaType: resolvedMediaType,
      targetUrl,
    })

    // ── Build system prompt and user message content ─────────────────────

    const systemPrompt =
      mode === 'analyze' ? SCREENSHOT_ANALYSIS_PROMPT : SCREENSHOT_TO_CODE_SYSTEM_PROMPT

    const userContent: any[] = [imageContent]

    if (description) {
      userContent.push({ type: 'text', text: `Additional context: ${description}` })
    }

    if (mode === 'analyze') {
      userContent.push({
        type: 'text',
        text: 'Analyze this screenshot and extract the complete design specification as JSON.',
      })
    } else {
      userContent.push({
        type: 'text',
        text: 'Convert this screenshot into pixel-perfect, production-ready HTML + TailwindCSS code. Match every visual detail exactly.',
      })
    }

    // ── Streaming or non-streaming response ──────────────────────────────

    if (stream && mode !== 'analyze') {
      return handleStreaming(systemPrompt, userContent)
    }

    const result = await generateFromScreenshot(systemPrompt, userContent)
    return NextResponse.json(result)
  } catch (err: any) {
    console.error('[builder/screenshot-to-code] Error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Processing failed' },
      { status: 500 },
    )
  }
}

// ─── Image Content Builder ──────────────────────────────────────────────────

async function buildImageContent(opts: {
  imageUrl?: string
  imageBase64?: string
  imageMediaType?: string
  targetUrl?: string
}): Promise<any> {
  // Priority: base64 > imageUrl > targetUrl

  if (opts.imageBase64 && opts.imageMediaType) {
    if (!ALLOWED_MIME_TYPES.includes(opts.imageMediaType)) {
      throw new Error(`Unsupported media type: ${opts.imageMediaType}. Supported: ${ALLOWED_MIME_TYPES.join(', ')}`)
    }
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: opts.imageMediaType,
        data: opts.imageBase64,
      },
    }
  }

  if (opts.imageUrl) {
    const fetched = await fetchImageAsBase64(opts.imageUrl)
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: fetched.mediaType,
        data: fetched.base64,
      },
    }
  }

  if (opts.targetUrl) {
    // Best-effort screenshot via thum.io public service.
    // For full browser-level capture (JS-rendered SPAs, auth-gated pages),
    // use zeus-browserd Playwright service instead.
    const screenshotUrl = `https://image.thum.io/get/width/1440/crop/900/noanimate/${opts.targetUrl}`
    const fetched = await fetchImageAsBase64(screenshotUrl)
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: fetched.mediaType,
        data: fetched.base64,
      },
    }
  }

  throw new Error('No image source provided')
}

async function fetchImageAsBase64(url: string): Promise<{ base64: string; mediaType: string }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) {
    throw new Error(`Failed to fetch image from URL: ${res.status} ${res.statusText}`)
  }

  const contentType = res.headers.get('content-type') || 'image/png'
  const mediaType = contentType.split(';')[0].trim()

  if (!ALLOWED_MIME_TYPES.includes(mediaType)) {
    throw new Error(`Unsupported image type from URL: ${mediaType}. Supported: ${ALLOWED_MIME_TYPES.join(', ')}`)
  }

  const arrayBuffer = await res.arrayBuffer()
  if (arrayBuffer.byteLength > MAX_IMAGE_SIZE) {
    throw new Error(`Image from URL exceeds 20MB limit (${(arrayBuffer.byteLength / 1024 / 1024).toFixed(1)}MB)`)
  }

  const base64 = Buffer.from(arrayBuffer).toString('base64')
  return { base64, mediaType }
}

// ─── Non-Streaming Generation ───────────────────────────────────────────────

async function generateFromScreenshot(
  systemPrompt: string,
  userContent: any[],
): Promise<ScreenshotResult> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 16000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Anthropic API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  const rawResponse = data.content
    .filter((c: any) => c.type === 'text')
    .map((c: any) => c.text)
    .join('')

  const artifacts = parseArtifacts(rawResponse)

  // Fallback: if no artifacts parsed, try to extract raw HTML
  if (artifacts.length === 0) {
    const htmlMatch = rawResponse.match(/<!DOCTYPE[\s\S]*<\/html>/i)
    if (htmlMatch) {
      artifacts.push({
        id: 'screenshot-to-code',
        title: 'Screenshot Reproduction',
        files: [{ filePath: 'index.html', content: htmlMatch[0] + '\n' }],
        prose: '',
      })
    }
  }

  return {
    artifacts,
    rawResponse,
    usage: data.usage
      ? { promptTokens: data.usage.input_tokens, completionTokens: data.usage.output_tokens }
      : undefined,
  }
}

// ─── Streaming Generation (SSE) ─────────────────────────────────────────────

function handleStreaming(systemPrompt: string, userContent: any[]): Response {
  const encoder = new TextEncoder()

  const readable = new ReadableStream({
    async start(controller) {
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': ANTHROPIC_KEY,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: MODEL,
            max_tokens: 16000,
            stream: true,
            system: systemPrompt,
            messages: [{ role: 'user', content: userContent }],
          }),
        })

        if (!res.ok) {
          const err = await res.text()
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: `Anthropic API error ${res.status}: ${err}` })}\n\n`),
          )
          controller.close()
          return
        }

        const reader = res.body?.getReader()
        if (!reader) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: 'No response body' })}\n\n`))
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const eventData = line.slice(6)
            if (eventData === '[DONE]') continue

            try {
              const evt = JSON.parse(eventData)
              if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ text: evt.delta.text })}\n\n`),
                )
              }
            } catch {
              // skip malformed SSE lines
            }
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (err: any) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: err.message })}\n\n`),
        )
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
