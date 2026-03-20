import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/zeus/benchmarks`, {
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ success: true, data: null })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action } = body
    const endpoint = action === 'run-gym' ? 'run-gym' : action === 'run-pipe' ? 'run-pipe' : null
    if (!endpoint) return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 })
    const res = await fetch(`${ZEUS_URL}/api/zeus/benchmarks/${endpoint}`, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 503 })
  }
}
