import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { transcript } = body

    if (!transcript?.trim()) {
      return NextResponse.json({ error: 'No transcript provided' }, { status: 400 })
    }

    // Send to Zeus message endpoint for processing
    const res = await fetch(`${ZEUS_URL}/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: transcript,
        channel: 'web',
        userId: 'jarvis-voice',
        metadata: { source: 'jarvis-voice-command' },
      }),
      signal: AbortSignal.timeout(30000),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Unknown error')
      return NextResponse.json({ error: errText }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json({
      response: data.response || data.message || data.text || 'Command received.',
      status: 'success',
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
