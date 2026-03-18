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

    // Zeus may return: { logs: [...] } | { events: [...] } | { entries: [...] } | raw array
    const rawItems: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.events)
      ? data.events
      : Array.isArray(data?.logs)
      ? data.logs
      : Array.isArray(data?.entries)
      ? data.entries
      : []

    const events = rawItems.slice(0, 20).map((entry: any, idx: number) => ({
      id: entry.id ?? entry._id ?? String(idx),
      text_preview:
        entry.text_preview ??
        entry.message ??
        entry.text ??
        entry.summary ??
        entry.description ??
        '(no preview)',
      channel: entry.channel ?? entry.adapter ?? entry.source ?? 'internal',
      timestamp:
        entry.timestamp ?? entry.createdAt ?? entry.created_at ?? new Date().toISOString(),
      type: entry.type ?? entry.event_type ?? 'pipeline_run',
    }))

    return NextResponse.json({ success: true, events })
  } catch {
    return NextResponse.json({ success: true, events: [] }, { status: 200 })
  }
}
