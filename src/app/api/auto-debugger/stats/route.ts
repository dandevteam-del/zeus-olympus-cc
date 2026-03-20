import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

const FALLBACK = {
  success: true,
  running: false,
  stats: { totalFixes: 0, applied: 0, pending: 0, failed: 0 },
  recentFixes: [],
  schedule: { realtime: '5-min scan', nightly: '2:45 AM' },
}

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/auto-debugger/stats`, {
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json(FALLBACK)
  }
}
