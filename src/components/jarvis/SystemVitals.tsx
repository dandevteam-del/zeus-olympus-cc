'use client'

import { Activity, Database, HardDrive, Cpu } from 'lucide-react'

interface HealthData {
  ok: boolean
  latencyMs: number
  db: { ok: boolean }
  redis: { ok: boolean }
}

interface SystemVitalsData {
  cpu: { cores: number; usage: number }
  memory: { percentage: number; used: number; total: number }
  uptime: number
}

interface SystemVitalsProps {
  health: HealthData | null
  vitals: SystemVitalsData | null
  zeusUptime?: number
  memoryUsage?: number
  memoryTotal?: number
}

function VitalGauge({ label, value, max, icon, color, unit }: {
  label: string; value: number; max: number; icon: React.ReactNode; color: string; unit?: string
}) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className="flex items-center gap-2">
      <div style={{ color }} className="opacity-60">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] font-mono text-white/40 uppercase">{label}</span>
          <span className="text-[10px] font-mono" style={{ color }}>
            {value}{unit || '%'}
          </span>
        </div>
        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
      </div>
    </div>
  )
}

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-400'}`} />
      <span className="text-[10px] font-mono text-white/50">{label}</span>
    </div>
  )
}

export default function SystemVitals({ health, vitals, zeusUptime, memoryUsage, memoryTotal }: SystemVitalsProps) {
  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  const memPct = memoryUsage && memoryTotal ? Math.round((memoryUsage / memoryTotal) * 100) : vitals?.memory.percentage ?? 0

  return (
    <div className="jarvis-glass p-5 flex flex-col gap-4">
      <div className="text-xs font-mono tracking-widest text-white/30 uppercase text-center">System Vitals</div>

      {/* Status dots */}
      <div className="flex justify-center gap-4">
        <StatusDot ok={health?.db?.ok ?? false} label="DB" />
        <StatusDot ok={health?.redis?.ok ?? false} label="Redis" />
        <StatusDot ok={health?.ok ?? false} label="API" />
      </div>

      {/* Gauges */}
      <div className="space-y-3.5">
        <VitalGauge
          label="CPU"
          value={vitals?.cpu.usage ?? 0}
          max={100}
          icon={<Cpu size={16} />}
          color={vitals && vitals.cpu.usage > 80 ? '#ef4444' : '#00f0ff'}
        />
        <VitalGauge
          label="Memory"
          value={memPct}
          max={100}
          icon={<HardDrive size={16} />}
          color={memPct > 85 ? '#f59e0b' : '#3d7eff'}
        />
        <VitalGauge
          label="Latency"
          value={health?.latencyMs ?? 0}
          max={500}
          icon={<Activity size={16} />}
          color={health && health.latencyMs > 200 ? '#f59e0b' : '#10b981'}
          unit="ms"
        />
      </div>

      {/* Uptime */}
      {zeusUptime !== undefined && (
        <div className="text-center">
          <div className="text-[9px] text-white/20 font-mono">
            Uptime: {formatUptime(zeusUptime)}
          </div>
        </div>
      )}
    </div>
  )
}
