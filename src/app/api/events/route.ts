import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS}/api/events`, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    // Events endpoint was SSE — proxy as JSON snapshot instead
    const text = await res.text()
    try {
      const data = JSON.parse(text)
      return NextResponse.json(data)
    } catch {
      // If Zeus returns SSE or non-JSON, return empty
      return NextResponse.json({ success: true, events: [], data: [] })
    }
  } catch (e: any) {
    return NextResponse.json({ success: true, events: [], data: [], error: e.message }, { status: 200 })
  }
}
