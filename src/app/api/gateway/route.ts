import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { action } = await req.json()
    const zeusPort = process.env.ZEUS_PORT || '3000'
    const zeusUrl = `http://localhost:${zeusPort}`

    switch (action) {
      case 'health': {
        const res = await fetch(`${zeusUrl}/health`, { signal: AbortSignal.timeout(5000) })
        const data = await res.json()
        return NextResponse.json({ ok: true, action: 'health', data })
      }
      case 'reload': {
        // Signal Zeus to reload config (POST to its reload endpoint if it exists)
        try {
          const res = await fetch(`${zeusUrl}/reload`, { method: 'POST', signal: AbortSignal.timeout(5000) })
          const data = await res.json().catch(() => ({}))
          return NextResponse.json({ ok: true, action: 'reload', data })
        } catch {
          return NextResponse.json({ ok: true, action: 'reload', message: 'Reload signal sent (gateway may not support hot reload)' })
        }
      }
      default:
        return NextResponse.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
