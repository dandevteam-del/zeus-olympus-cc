import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function POST(req: NextRequest) {
  try {
    // Forward the raw body to Zeus — Twilio sends form-encoded data
    const body = await req.text()
    const res = await fetch(`${ZEUS}/api/calling/webhooks/twilio`, {
      method: 'POST',
      headers: {
        'Content-Type': req.headers.get('content-type') || 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(15000),
    })
    const text = await res.text()
    // Return TwiML response
    return new NextResponse(text, {
      headers: { 'Content-Type': 'text/xml' },
    })
  } catch (e: any) {
    return new NextResponse(
      "<?xml version='1.0' encoding='UTF-8'?><Response/>",
      { headers: { 'Content-Type': 'text/xml' } },
    )
  }
}
