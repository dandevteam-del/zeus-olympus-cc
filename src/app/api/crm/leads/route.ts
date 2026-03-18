import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams.toString()
    const url = `${ZEUS_URL}/api/crm/leads${params ? '?' + params : ''}`
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
