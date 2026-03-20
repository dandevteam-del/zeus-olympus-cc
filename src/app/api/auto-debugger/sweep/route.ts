import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function POST() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/auto-debugger/sweep`, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 503 })
  }
}
