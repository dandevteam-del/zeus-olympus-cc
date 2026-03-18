/**
 * AI website generation engine.
 * Sends prompts to Zeus/Anthropic and returns structured file output.
 */

import { builderSystemPrompt } from './system-prompt'
import { parseArtifacts, type ParsedArtifact } from './artifact-parser'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface GenerateRequest {
  prompt: string
  template?: string
  existingFiles?: Record<string, string>
  conversationHistory?: { role: 'user' | 'assistant'; content: string }[]
}

export interface GenerateResult {
  artifacts: ParsedArtifact[]
  rawResponse: string
  usage?: { promptTokens: number; completionTokens: number }
}

// ─── Generator ──────────────────────────────────────────────────────────────

const ZEUS_URL = process.env.ZEUS_BRAIN_URL || 'http://localhost:3000'
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || ''

/**
 * Generate website code via Anthropic API directly.
 * Falls back to Zeus brain if ANTHROPIC_API_KEY is not set.
 */
export async function generateWebsite(req: GenerateRequest): Promise<GenerateResult> {
  const systemPrompt = builderSystemPrompt({
    template: req.template,
    existingFiles: req.existingFiles,
  })

  const messages: { role: string; content: string }[] = []

  // Add conversation history
  if (req.conversationHistory) {
    for (const msg of req.conversationHistory) {
      messages.push({ role: msg.role, content: msg.content })
    }
  }

  // Add current prompt
  messages.push({ role: 'user', content: req.prompt })

  if (ANTHROPIC_KEY) {
    return generateViaAnthropic(systemPrompt, messages)
  }
  return generateViaZeus(systemPrompt, messages)
}

async function generateViaAnthropic(
  systemPrompt: string,
  messages: { role: string; content: string }[]
): Promise<GenerateResult> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16000,
      system: systemPrompt,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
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

  return {
    artifacts,
    rawResponse,
    usage: data.usage
      ? { promptTokens: data.usage.input_tokens, completionTokens: data.usage.output_tokens }
      : undefined,
  }
}

async function generateViaZeus(
  systemPrompt: string,
  messages: { role: string; content: string }[]
): Promise<GenerateResult> {
  // Format for Zeus CanonicalMessage
  const lastMessage = messages[messages.length - 1]

  const res = await fetch(`${ZEUS_URL}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channel: 'web',
      user_id: 'builder',
      text: lastMessage.content,
      metadata: {
        system_prompt: systemPrompt,
        conversation_history: messages.slice(0, -1),
      },
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Zeus API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  const rawResponse = data.response || data.text || ''
  const artifacts = parseArtifacts(rawResponse)

  return { artifacts, rawResponse }
}

// ─── Streaming generator ────────────────────────────────────────────────────

export async function* streamWebsite(
  req: GenerateRequest
): AsyncGenerator<string, void, unknown> {
  const systemPrompt = builderSystemPrompt({
    template: req.template,
    existingFiles: req.existingFiles,
  })

  const messages: { role: string; content: string }[] = []
  if (req.conversationHistory) {
    for (const msg of req.conversationHistory) {
      messages.push({ role: msg.role, content: msg.content })
    }
  }
  messages.push({ role: 'user', content: req.prompt })

  if (!ANTHROPIC_KEY) {
    // Non-streaming fallback via Zeus
    const result = await generateViaZeus(systemPrompt, messages)
    yield result.rawResponse
    return
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16000,
      stream: true,
      system: systemPrompt,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Anthropic streaming error ${res.status}: ${err}`)
  }

  const reader = res.body?.getReader()
  if (!reader) throw new Error('No response body')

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
      const data = line.slice(6)
      if (data === '[DONE]') return

      try {
        const evt = JSON.parse(data)
        if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
          yield evt.delta.text
        }
      } catch {
        // skip malformed SSE lines
      }
    }
  }
}
