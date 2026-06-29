import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://5.78.121.13:3000'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const res = await fetch(`${ZEUS}/api/calling/webhooks/vapi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ ok: true, error: e.message }, { status: 200 })
  }
}
