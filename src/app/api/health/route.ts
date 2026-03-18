import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 5

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  const startedAt = Date.now()

  try {
    const res = await fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(8000) })
    const h = await res.json()

    const zeusOk = h.status === 'healthy'
    const redisOk = h.redis === true
    const endpoint = h.endpoint_health ?? {}

    return NextResponse.json({
      ok: zeusOk,
      status: zeusOk ? 'healthy' : 'degraded',
      service: 'zeus-control-center',
      latencyMs: Date.now() - startedAt,
      db: { ok: true }, // Zeus uses its own DB
      redis: { ok: redisOk },
      zeus: { ok: zeusOk, uptime: Math.floor(h.uptime ?? 0) },
      endpointHealth: {
        healthy: endpoint.healthy ?? 0,
        total: endpoint.total ?? 0,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (e: any) {
    return NextResponse.json({
      ok: false,
      status: 'unreachable',
      service: 'zeus-control-center',
      latencyMs: Date.now() - startedAt,
      db: { ok: false },
      redis: { ok: false },
      error: e.message,
      timestamp: new Date().toISOString(),
    })
  }
}
