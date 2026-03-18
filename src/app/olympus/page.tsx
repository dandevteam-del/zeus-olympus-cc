'use client'

import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui'

interface OlympusStatus {
  zeus: { status: string; uptime: number; memoryUsage: number; memoryTotal: number; handlers: number; config: { provider: string; model: string }; pid: number }
  poseidon: { connected: boolean; clientCount: number; portalUrl: string | null; lastHeartbeat: string | null }
  hades: { connected: boolean; agencyCount: number; revenue: { mrr: number; arr: number }; engines: string[]; lastHeartbeat: string | null }
  signedCommands?: { id: string; command: string; source: string; timestamp: string }[]
  providers?: { name: string; status: string }[]
}

export default function OlympusPage() {
  const [data, setData] = useState<OlympusStatus | null>(null)

  useEffect(() => {
    const load = () => {
      fetch('/api/olympus/status')
        .then(r => r.json())
        .then(d => setData(d))
        .catch(() => {})
    }
    load()
    const i = setInterval(load, 15000)
    return () => clearInterval(i)
  }, [])

  const fmtUptime = (s: number) => {
    const d = Math.floor(s / 86400)
    const h = Math.floor((s % 86400) / 3600)
    const m = Math.floor((s % 3600) / 60)
    if (d > 0) return `${d}d ${h}h ${m}m`
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  const fmtBytes = (b: number) => b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`

  const defaultProviders = [
    { name: 'Anthropic', status: 'unknown' },
    { name: 'OpenAI', status: 'unknown' },
    { name: 'Google', status: 'unknown' },
    { name: 'MiniMax', status: 'unknown' },
    { name: 'OpenRouter', status: 'unknown' },
    { name: 'ElevenLabs', status: 'unknown' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Olympus Hierarchy</h1>
        <p className="text-sm text-[#888]">Zeus, Poseidon, and Hades — system status, commands, and provider health.</p>
      </div>

      {/* Three Gods */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Zeus */}
        <div className="ob-glass rounded-xl p-5 ob-glow">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">&#9889;</span>
              <span className="text-sm font-bold ob-gradient-text">ZEUS</span>
            </div>
            <Badge tone={data?.zeus.status === 'active' ? 'green' : 'red'}>{data?.zeus.status?.toUpperCase() || 'UNKNOWN'}</Badge>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">Supreme Orchestrator</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Uptime</span><span className="font-mono text-[#e5e5e5]">{data ? fmtUptime(data.zeus.uptime) : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Memory</span><span className="font-mono text-[#e5e5e5]">{data ? `${fmtBytes(data.zeus.memoryUsage)} / ${fmtBytes(data.zeus.memoryTotal)}` : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Handlers</span><span className="font-mono text-[#e5e5e5]">{data?.zeus.handlers ?? '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Model</span><span className="font-mono text-[#e5e5e5]">{data ? `${data.zeus.config.provider}/${data.zeus.config.model}` : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">PID</span><span className="font-mono text-[#e5e5e5]">{data?.zeus.pid ?? '--'}</span></div>
          </div>
        </div>

        {/* Poseidon */}
        <div className="ob-glass rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">&#127754;</span>
              <span className="text-sm font-bold text-blue-400">POSEIDON</span>
            </div>
            <Badge tone={data?.poseidon.connected ? 'green' : 'yellow'}>{data?.poseidon.connected ? 'CONNECTED' : 'DISCONNECTED'}</Badge>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">Client Portal Gateway</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Clients Served</span><span className="font-mono text-[#e5e5e5]">{data?.poseidon.clientCount ?? '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Portal URL</span><span className="text-[#e5e5e5]">{data?.poseidon.portalUrl ? <a href={data.poseidon.portalUrl} className="text-blue-400 hover:underline">{data.poseidon.portalUrl}</a> : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Last Heartbeat</span><span className="font-mono text-[#e5e5e5]">{data?.poseidon.lastHeartbeat ? new Date(data.poseidon.lastHeartbeat).toLocaleTimeString() : '--'}</span></div>
          </div>
        </div>

        {/* Hades */}
        <div className="ob-glass rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">&#128293;</span>
              <span className="text-sm font-bold text-orange-400">HADES</span>
            </div>
            <Badge tone={data?.hades.connected ? 'green' : 'yellow'}>{data?.hades.connected ? 'CONNECTED' : 'DISCONNECTED'}</Badge>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">Empire & Revenue Engine</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Revenue Lines</span><span className="font-mono text-[#e5e5e5]">{data?.hades.engines?.length ?? '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Agencies</span><span className="font-mono text-[#e5e5e5]">{data?.hades.agencyCount ?? '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">MRR</span><span className="font-mono text-[#e5e5e5]">{data ? `$${data.hades.revenue.mrr.toLocaleString()}` : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">ARR</span><span className="font-mono text-[#e5e5e5]">{data ? `$${data.hades.revenue.arr.toLocaleString()}` : '--'}</span></div>
            <div className="flex justify-between"><span className="text-[#888]">Last Heartbeat</span><span className="font-mono text-[#e5e5e5]">{data?.hades.lastHeartbeat ? new Date(data.hades.lastHeartbeat).toLocaleTimeString() : '--'}</span></div>
          </div>
        </div>
      </div>

      {/* Signed Commands */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Signed Commands Log</h2>
        <div className="ob-glass rounded-xl p-5 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#888]">
              <tr>
                <th className="p-2 text-xs">Command</th>
                <th className="p-2 text-xs">Source</th>
                <th className="p-2 text-xs">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {(data?.signedCommands ?? []).length === 0 ? (
                <tr><td className="p-4 text-[#555]" colSpan={3}>No signed commands recorded.</td></tr>
              ) : (
                (data?.signedCommands ?? []).map(cmd => (
                  <tr key={cmd.id} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-[#e5e5e5] font-mono text-xs">{cmd.command}</td>
                    <td className="p-2 text-[#e5e5e5]">{cmd.source}</td>
                    <td className="p-2 text-xs text-[#888]">{new Date(cmd.timestamp).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Provider Status */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Provider Status</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {(data?.providers ?? defaultProviders).map(p => (
              <div key={p.name} className="flex items-center gap-2 text-sm">
                <span className={`inline-block w-2 h-2 rounded-full ${p.status === 'active' || p.status === 'ok' ? 'bg-green-500' : p.status === 'unknown' ? 'bg-[#555]' : 'bg-red-500'}`} />
                <span className="text-[#e5e5e5]">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
