import { NextResponse } from 'next/server'
import os from 'os'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(10000) })
    const h = await res.json()

    const hw = h.hardware?.metrics ?? {}
    const jarvis = h.subsystems?.jarvis ?? {}
    const tactical = jarvis.tactical ?? {}
    const vitals = jarvis.system_vitals ?? {}
    const swarm = h.enhancements?.agentSwarm ?? {}
    const selfDebug = h.subsystems?.self_debugger ?? {}
    const crashGuard = h.crash_loop_guardian ?? {}

    // Fallback to OS-level data when hardware profiler hasn't populated
    const cpuCores = hw.cpu?.cores ?? os.cpus().length
    const cpuUsage = hw.cpu?.load ?? Math.round(os.loadavg()[0] * 100 / cpuCores)
    const memTotal = hw.memory?.total ?? os.totalmem()
    const memUsed = hw.memory?.used ?? (os.totalmem() - os.freemem())
    const memPct = hw.memory?.usedPercent ?? Math.round((memUsed / memTotal) * 100)

    return NextResponse.json({
      systemVitals: {
        cpu: {
          cores: cpuCores,
          usage: Math.min(100, Math.round(cpuUsage)),
        },
        memory: {
          percentage: memPct,
          used: memUsed,
          total: memTotal,
        },
        uptime: Math.floor(h.uptime ?? os.uptime()),
      },
      tacticalSituation: {
        threatLevel: tactical.currentThreatLevel ?? (
          (crashGuard.activeCriticals ?? 0) > 0 ? 'red' :
          (crashGuard.activeWarnings ?? 0) > 0 ? 'yellow' :
          (selfDebug.open_incidents ?? 0) > 3 ? 'yellow' : 'green'
        ),
        activeThreats: tactical.threatsDetected ?? selfDebug.open_incidents ?? 0,
        lastScan: new Date().toISOString(),
      },
      swarmStats: {
        totalTasks: swarm.executionCount ?? 0,
        activeAgents: swarm.activeWorkers ?? 0,
        activeSwarms: 0,
      },
      jarvisCapabilities: {
        total: jarvis.total_capabilities ?? 0,
        implemented: jarvis.implemented ?? 0,
        coverage: jarvis.coverage ?? '0%',
      },
      healthScore: vitals.healthScore ?? 100,
      activeAlerts: vitals.activeAlerts ?? 0,
      monitoring: vitals.monitoring ?? true,
      crashGuardian: {
        mode: crashGuard.mode ?? 'NORMAL',
        uptime: crashGuard.uptime ?? 0,
        safeModeEntries: crashGuard.safeModeEntries ?? 0,
      },
      selfHealer: {
        totalErrors: h.subsystems?.self_healer?.total_errors ?? 0,
        autoHealed: h.subsystems?.self_healer?.auto_healed ?? 0,
        circuitBreaks: h.subsystems?.self_healer?.circuit_breaks ?? 0,
      },
      debugger: {
        openIncidents: selfDebug.open_incidents ?? 0,
        autoFixed: selfDebug.auto_fixed ?? 0,
        totalIncidents: selfDebug.total_incidents ?? 0,
      },
    })
  } catch (e: any) {
    // Full fallback using local OS data
    const cpuCores = os.cpus().length
    const memTotal = os.totalmem()
    const memUsed = memTotal - os.freemem()

    return NextResponse.json({
      systemVitals: {
        cpu: { cores: cpuCores, usage: Math.min(100, Math.round(os.loadavg()[0] * 100 / cpuCores)) },
        memory: { percentage: Math.round((memUsed / memTotal) * 100), used: memUsed, total: memTotal },
        uptime: Math.floor(os.uptime()),
      },
      tacticalSituation: { threatLevel: 'yellow', activeThreats: 0, lastScan: new Date().toISOString() },
      swarmStats: { totalTasks: 0, activeAgents: 0, activeSwarms: 0 },
      error: e.message,
    })
  }
}
