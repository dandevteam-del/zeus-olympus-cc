import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS}/api/skills`, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ success: true, skills: [], error: e.message }, { status: 200 })
  }
}

export async function POST(req: NextRequest) {
  try {
    // Forward multipart or JSON body to Zeus
    const contentType = req.headers.get('content-type') || 'application/json'
    const body = await req.arrayBuffer()
    const res = await fetch(`${ZEUS}/api/skills`, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body,
      signal: AbortSignal.timeout(30000),
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 200 })
  }
}
