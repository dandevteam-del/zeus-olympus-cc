'use client'

import { useEffect, useState } from 'react'

type HealthData = {
  ok: boolean; status: string; latencyMs: number
  db: { ok: boolean }; redis: { ok: boolean }
  zeus: { ok: boolean; uptime: number }
  endpointHealth: { healthy: number; total: number }
}

type Provider = { name: string; status: string }
type VpsMetrics = { cpu: number | null; memory: number | null; disk: number | null; uptime: number | null }

const PROVIDER_NAMES = ['Anthropic', 'OpenAI', 'Google', 'MiniMax', 'OpenRouter', 'ElevenLabs']

const STATUS_COLOR: Record<string, string> = {
  ok: 'bg-green-900/40 text-green-400',
  healthy: 'bg-green-900/40 text-green-400',
  degraded: 'bg-yellow-900/40 text-yellow-400',
  down: 'bg-red-900/40 text-red-400',
  unknown: 'bg-[#222] text-[#555]',
  unreachable: 'bg-red-900/40 text-red-400',
}

function Gauge({ label, value }: { label: string; value: number | null }) {
  const pct = value ?? 0
  const color = pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-yellow-500' : 'bg-green-500'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[#888]">{label}</span>
        <span className="text-[#e5e5e5]">{value !== null ? `${pct}%` : 'N/A'}</span>
      </div>
      <div className="h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function HealthPage() {
  const [health, setHealth] = useState<HealthData | null>(null)
  const [providers, setProviders] = useState<Provider[]>([])
  const [vps, setVps] = useState<VpsMetrics>({ cpu: null, memory: null, disk: null, uptime: null })
  const [resetting, setResetting] = useState(false)
  const [resetMsg, setResetMsg] = useState('')

  async function refresh() {
    try {
      const [hRes, oRes, jRes] = await Promise.allSettled([
        fetch('/api/health').then(r => r.json()),
        fetch('/api/olympus/status').then(r => r.json()),
        fetch('/api/jarvis/status').then(r => r.json()),
      ])
      if (hRes.status === 'fulfilled') setHealth(hRes.value)
      if (oRes.status === 'fulfilled') {
        const data = oRes.value
        const gods = data?.gods || data?.hierarchy || []
        const zeusGod = Array.isArray(gods) ? gods.find((g: any) => g.name === 'Zeus') : null
        const providerHealth = zeusGod?.providers || data?.providers || []
        setProviders(PROVIDER_NAMES.map(name => {
          const found = providerHealth.find((p: any) => p.name?.toLowerCase().includes(name.toLowerCase()))
          return { name, status: found?.status || found?.health || 'unknown' }
        }))
      }
      if (jRes.status === 'fulfilled') {
        const m = jRes.value?.metrics || jRes.value?.system || jRes.value || {}
        setVps({ cpu: m.cpu ?? m.cpuPercent ?? null, memory: m.memory ?? m.memoryPercent ?? null, disk: m.disk ?? m.diskPercent ?? null, uptime: m.uptime ?? null })
      }
    } catch { /* offline */ }
  }

  useEffect(() => { refresh(); const t = setInterval(refresh, 10000); return () => clearInterval(t) }, [])

  async function handleReset() {
    setResetting(true); setResetMsg('')
    try {
      const res = await fetch('/api/health', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset-circuits' }) })
      const data = await res.json()
      setResetMsg(data.success ? 'Circuits reset successfully' : `Error: ${data.error}`)
    } catch (e: any) { setResetMsg(`Error: ${e.message}`) }
    setResetting(false)
    setTimeout(() => setResetMsg(''), 3000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#e5e5e5]">System Health</h1>
        <p className="text-sm text-[#555]">Live status of all Zeus OS subsystems</p>
      </div>

      {/* System Health Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="ob-glass rounded-xl p-4 text-center">
          <p className="text-xs text-[#555] uppercase tracking-wide mb-2">Zeus Engine</p>
          <span className={`px-3 py-1 text-sm rounded ${STATUS_COLOR[health?.status || 'unknown']}`}>{health?.status || 'checking...'}</span>
        </div>
        <div className="ob-glass rounded-xl p-4 text-center">
          <p className="text-xs text-[#555] uppercase tracking-wide mb-2">Database</p>
          <span className={`px-3 py-1 text-sm rounded ${health?.db?.ok ? STATUS_COLOR.ok : STATUS_COLOR.down}`}>{health?.db?.ok ? 'OK' : 'DOWN'}</span>
        </div>
        <div className="ob-glass rounded-xl p-4 text-center">
          <p className="text-xs text-[#555] uppercase tracking-wide mb-2">Redis</p>
          <span className={`px-3 py-1 text-sm rounded ${health?.redis?.ok ? STATUS_COLOR.ok : STATUS_COLOR.down}`}>{health?.redis?.ok ? 'OK' : 'DOWN'}</span>
        </div>
        <div className="ob-glass rounded-xl p-4 text-center">
          <p className="text-xs text-[#555] uppercase tracking-wide mb-2">Latency</p>
          <p className="text-2xl font-bold text-[#e5e5e5]">{health?.latencyMs ?? '—'}<span className="text-sm text-[#555]">ms</span></p>
        </div>
      </div>

      {/* Provider Health */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">LLM Provider Health</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(providers.length > 0 ? providers : PROVIDER_NAMES.map(n => ({ name: n, status: 'unknown' }))).map(p => (
            <div key={p.name} className="text-center">
              <p className="text-sm text-[#e5e5e5] mb-1">{p.name}</p>
              <span className={`inline-block px-2 py-0.5 text-xs rounded capitalize ${STATUS_COLOR[p.status] || STATUS_COLOR.unknown}`}>{p.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* VPS Gauges */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">VPS Resources</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <Gauge label="CPU" value={vps.cpu} />
          <Gauge label="Memory" value={vps.memory} />
          <Gauge label="Disk" value={vps.disk} />
        </div>
        {vps.uptime != null && <p className="text-xs text-[#555] mt-3">Uptime: {Math.floor(vps.uptime / 3600)}h {Math.floor((vps.uptime % 3600) / 60)}m</p>}
      </div>

      {/* Reset Circuits */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Circuit Breaker Control</h2>
        <div className="flex items-center gap-4">
          <button onClick={handleReset} disabled={resetting} className="px-4 py-2 text-sm rounded bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-900/40 transition-colors disabled:opacity-50">
            {resetting ? 'Resetting...' : 'Reset Circuits'}
          </button>
          {resetMsg && <span className={`text-sm ${resetMsg.startsWith('Error') ? 'text-red-400' : 'text-green-400'}`}>{resetMsg}</span>}
        </div>
        <p className="text-xs text-[#555] mt-2">Resets all circuit breakers in the Zeus governor.</p>
      </div>
    </div>
  )
}
