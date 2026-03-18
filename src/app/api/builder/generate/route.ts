import { NextRequest, NextResponse } from 'next/server'
import { streamWebsite, generateWebsite } from '@/lib/builder/generate'

export const maxDuration = 120

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { prompt, template, existingFiles, conversationHistory, stream } = body

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 })
    }

    if (stream) {
      // Streaming response
      const encoder = new TextEncoder()
      const readable = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of streamWebsite({ prompt, template, existingFiles, conversationHistory })) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`))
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

    // Non-streaming response
    const result = await generateWebsite({ prompt, template, existingFiles, conversationHistory })
    return NextResponse.json(result)
  } catch (err: any) {
    console.error('[builder/generate] Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
