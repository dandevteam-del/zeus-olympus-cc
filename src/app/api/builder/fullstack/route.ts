import { NextRequest, NextResponse } from 'next/server'

/**
 * Full-Stack Generation API — generates complete app in one shot
 * Chains: schema + auth + API routes + frontend pages
 * Uses Anthropic Claude with structured app-builder system prompt
 */

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || ''
const MODEL = 'claude-sonnet-4-20250514'

const FULLSTACK_SYSTEM_PROMPT = `You are Zeus App Builder — an AI full-stack application generator that creates complete, production-ready applications from natural language descriptions.

When the user describes an application, you generate ALL of the following in a single response:

1. **Database Schema** (Prisma format)
   - All models with proper relations
   - Indexes, unique constraints, enums
   - Wrap in: <boltAction type="file" filePath="prisma/schema.prisma">

2. **Authentication** (NextAuth.js or custom JWT)
   - Auth provider setup
   - Login/signup pages
   - Protected route middleware
   - Wrap each file in: <boltAction type="file" filePath="...">

3. **API Routes** (Next.js App Router)
   - CRUD endpoints for each model
   - Input validation
   - Error handling
   - Wrap each file in: <boltAction type="file" filePath="...">

4. **Frontend Pages** (React + Tailwind)
   - Dashboard with data overview
   - List/detail views for each entity
   - Forms for create/edit
   - Navigation and layout
   - Wrap each file in: <boltAction type="file" filePath="...">

5. **Configuration**
   - package.json with all dependencies
   - tailwind.config.ts
   - Environment variables template (.env.example)

RULES:
- Use Next.js 14+ App Router (app/ directory)
- Use Tailwind CSS for all styling
- Use TypeScript everywhere
- Use Prisma ORM for database
- Generate COMPLETE, working files — no placeholders or TODOs
- Dark theme by default (bg-[#0a0a0a], text-[#e5e5e5])
- Every file wrapped in <boltAction type="file" filePath="...">content</boltAction>
- Start response with a brief 1-2 sentence description, then immediately output all files`

export const maxDuration = 120

export async function POST(req: NextRequest) {
  try {
    const { prompt, stream } = await req.json()

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 })
    }

    if (!ANTHROPIC_KEY) {
      return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 500 })
    }

    const messages = [
      {
        role: 'user' as const,
        content: `Build a complete full-stack application: ${prompt}\n\nGenerate ALL files needed — database schema, auth, API routes, frontend pages, and configuration. Output every file in <boltAction> tags.`,
      },
    ]

    if (stream) {
      return handleStreaming(messages)
    }

    // Non-streaming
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
        system: FULLSTACK_SYSTEM_PROMPT,
        messages,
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

    return NextResponse.json({
      rawResponse,
      usage: data.usage
        ? { promptTokens: data.usage.input_tokens, completionTokens: data.usage.output_tokens }
        : undefined,
    })
  } catch (err: any) {
    console.error('[builder/fullstack] Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

function handleStreaming(messages: Array<{ role: string; content: string }>): Response {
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
            system: FULLSTACK_SYSTEM_PROMPT,
            messages,
          }),
        })

        if (!res.ok) {
          const err = await res.text()
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: `API error ${res.status}: ${err}` })}\n\n`))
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
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: evt.delta.text })}\n\n`))
              }
            } catch { /* skip */ }
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (err: any) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: err.message })}\n\n`))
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
