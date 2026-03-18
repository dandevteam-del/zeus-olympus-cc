import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/exodus/platforms`, { signal: AbortSignal.timeout(10000) })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
