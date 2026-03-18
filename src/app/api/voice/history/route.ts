import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    // Fetch health stats and call history in parallel
    const [healthRes, callsRes] = await Promise.allSettled([
      fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(10000) }),
      fetch(`${ZEUS_URL}/api/calling/calls`, { signal: AbortSignal.timeout(10000) }),
    ])

    // Parse health data
    let h: any = {}
    if (healthRes.status === 'fulfilled' && healthRes.value.ok) {
      try { h = await healthRes.value.json() } catch { /* ignore */ }
    }

    // Parse calls data
    let recentCalls: any[] = []
    if (callsRes.status === 'fulfilled' && callsRes.value.ok) {
      try {
        const callsData = await callsRes.value.json()
        const rawCalls: any[] = Array.isArray(callsData)
          ? callsData
          : Array.isArray(callsData?.calls)
          ? callsData.calls
          : Array.isArray(callsData?.data)
          ? callsData.data
          : []

        recentCalls = rawCalls.slice(0, 20).map((call: any) => ({
          id: call.id ?? call.call_id ?? call._id,
          phoneNumber: call.phone_number ?? call.to ?? call.phoneNumber ?? 'Unknown',
          direction: call.direction ?? 'outbound',
          status: call.status ?? 'completed',
          duration: call.duration_seconds ?? call.duration ?? 0,
          cost: call.cost ?? 0,
          timestamp: call.created_at ?? call.timestamp ?? call.createdAt ?? new Date().toISOString(),
          assistant: call.assistant_id ?? call.assistant ?? 'Zeus',
        }))
      } catch { /* ignore */ }
    }

    const pipeline = h.subsystems?.voice_pipeline ?? {}
    const engine = h.subsystems?.voice_engine ?? {}

    return NextResponse.json({
      recentCalls,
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
