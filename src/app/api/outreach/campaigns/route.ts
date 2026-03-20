import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/outreach/campaigns`, {
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ success: true, campaigns: [], stats: null })
  }
}
