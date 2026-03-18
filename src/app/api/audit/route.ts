import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS}/api/audit`, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ success: true, logs: [], error: e.message }, { status: 200 })
  }
}
