import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
const ZEUS = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

const EMPTY = { waiting: 0, active: 0, completed: 0, failed: 0, jobs: [] }

function normalizeStatus(status: string): keyof typeof EMPTY {
  const s = (status ?? '').toLowerCase()
  if (s === 'waiting' || s === 'pending' || s === 'queued') return 'waiting'
  if (s === 'active' || s === 'running' || s === 'processing') return 'active'
  if (s === 'completed' || s === 'succeeded' || s === 'done' || s === 'success') return 'completed'
  if (s === 'failed' || s === 'error' || s === 'errored') return 'failed'
  return 'waiting'
}

export async function GET() {
  try {
    const res = await fetch(`${ZEUS}/api/jobs`, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()

    // Handle: { queue: { waiting, active, completed, failed }, jobs: [...] }
    if (data?.queue && typeof data.queue === 'object') {
      const q = data.queue
      return NextResponse.json({
        waiting: q.waiting ?? 0,
        active: q.active ?? 0,
        completed: q.completed ?? 0,
        failed: q.failed ?? 0,
        jobs: Array.isArray(data.jobs) ? data.jobs : [],
      })
    }

    // Handle: { counts: { waiting, active, completed, failed }, items: [...] }
    if (data?.counts && typeof data.counts === 'object') {
      const c = data.counts
      return NextResponse.json({
        waiting: c.waiting ?? 0,
        active: c.active ?? 0,
        completed: c.completed ?? 0,
        failed: c.failed ?? 0,
        jobs: Array.isArray(data.items) ? data.items : [],
      })
    }

    // Handle: raw array of job objects
    const jobArray: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.jobs)
      ? data.jobs
      : Array.isArray(data?.items)
      ? data.items
      : []

    const counts = { waiting: 0, active: 0, completed: 0, failed: 0 }
    for (const job of jobArray) {
      const key = normalizeStatus(job?.status ?? '')
      if (key in counts) counts[key as keyof typeof counts]++
    }

    return NextResponse.json({ ...counts, jobs: jobArray })
  } catch {
    return NextResponse.json(EMPTY, { status: 200 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, jobId } = body

    if (action === 'retry' && jobId) {
      const res = await fetch(`${ZEUS}/api/jobs/${encodeURIComponent(jobId)}/retry`, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
      })
      const data = await res.json()
      return NextResponse.json(data, { status: res.status })
    }

    if (action === 'clear') {
      const res = await fetch(`${ZEUS}/api/jobs/clear`, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
      })
      const data = await res.json()
      return NextResponse.json(data, { status: res.status })
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 503 })
  }
}
