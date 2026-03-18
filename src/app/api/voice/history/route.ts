import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    // Pull voice stats from Zeus /health endpoint
    const res = await fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(10000) })
    const h = await res.json()

    const pipeline = h.subsystems?.voice_pipeline ?? {}
    const engine = h.subsystems?.voice_engine ?? {}

    return NextResponse.json({
      recentCalls: [],
      activeCall: engine.activeSessions > 0 ? { phoneNumber: 'Active session', status: 'in-progress' } : null,
      stats: {
        totalCalls: pipeline.total_calls ?? engine.totalSessions ?? 0,
        totalDurationMinutes: Math.round(pipeline.total_minutes ?? engine.totalDurationMin ?? 0),
        totalCost: 0,
        avgDurationSeconds: engine.totalSessions > 0
          ? Math.round((engine.totalDurationSec ?? 0) / engine.totalSessions)
          : 0,
      },
      config: {
        maxConcurrentCalls: engine.config?.maxConcurrentCalls ?? 20,
        defaultAgent: engine.config?.defaultAgent ?? 'Zeus',
        nepqEnabled: engine.config?.nepqEnabled ?? true,
        twilio: pipeline.available?.twilio ?? false,
        elevenlabs: pipeline.available?.elevenlabs ?? false,
        ready: pipeline.available?.ready ?? false,
      },
    })
  } catch {
    return NextResponse.json({
      recentCalls: [],
      activeCall: null,
      stats: { totalCalls: 0, totalDurationMinutes: 0, totalCost: 0, avgDurationSeconds: 0 },
    })
  }
}
