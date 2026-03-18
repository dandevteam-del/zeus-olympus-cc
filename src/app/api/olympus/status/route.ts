import { NextResponse } from 'next/server'
import os from 'os'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    // Fetch both endpoints in parallel for richer data
    const [statusRes, healthRes] = await Promise.allSettled([
      fetch(`${ZEUS_URL}/api/olympus/status`, { signal: AbortSignal.timeout(10000) }),
      fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(10000) }),
    ])

    const raw = statusRes.status === 'fulfilled' ? await statusRes.value.json() : {}
    const health = healthRes.status === 'fulfilled' ? await healthRes.value.json() : {}

    const zeus = raw.zeus ?? {}
    const poseidon = raw.poseidon
    const hades = raw.hades

    return NextResponse.json({
      zeus: {
        role: zeus.role || 'Supreme Orchestrator',
        status: zeus.status === 'healthy' ? 'active' : zeus.status || 'unknown',
        uptime: zeus.uptime_s ?? zeus.uptime ?? Math.floor(health.uptime ?? 0),
        memoryUsage: ((zeus.memory_mb ?? 0) * 1024 * 1024) || (health.hardware?.metrics?.memory?.used ?? (os.totalmem() - os.freemem())),
        memoryTotal: ((zeus.memory_total_mb ?? 0) * 1024 * 1024) || (health.hardware?.metrics?.memory?.total ?? os.totalmem()),
        handlers: zeus.handlers_registered ?? zeus.handlers ?? 0,
        config: {
          provider: health.active_provider ?? 'anthropic',
          model: health.active_model ?? 'claude-sonnet-4-6',
        },
      },
      poseidon: poseidon ? {
        connected: true,
        lastHeartbeat: poseidon.last_heartbeat ?? raw.last_updated,
        clientCount: poseidon.client_count ?? 0,
        portalUrl: poseidon.portal_url ?? '/portal',
      } : {
        connected: false,
        lastHeartbeat: null,
        clientCount: 0,
        portalUrl: null,
      },
      hades: hades ? {
        connected: true,
        lastHeartbeat: hades.last_heartbeat ?? raw.last_updated,
        agencyCount: hades.agency_count ?? 0,
        revenue: hades.revenue ?? { mrr: 0, arr: 0 },
        engines: hades.engines ?? [],
      } : {
        connected: false,
        lastHeartbeat: null,
        agencyCount: 0,
        revenue: { mrr: 0, arr: 0 },
        engines: [],
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
