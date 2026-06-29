'use client'

import { useEffect, useState, useCallback } from 'react'
import { Badge, A, Button, Input } from '@/components/ui'
import { CRMOverview } from '@/components/dashboard/CRMOverview'
import { Leads } from '@/components/dashboard/Leads'
import { Pipeline } from '@/components/dashboard/Pipeline'
import { Campaigns } from '@/components/dashboard/Campaigns'
import { AccountabilityScoreboard } from '@/components/dashboard/AccountabilityScoreboard'

interface OlympusStatus {
  zeus: { role: string; status: string; uptime: number; memoryUsage: number; memoryTotal: number; handlers: number; config: { provider: string; model: string } }
  poseidon: { connected: boolean; lastHeartbeat: string | null; clientCount: number; portalUrl: string | null }
  hades: { connected: boolean; lastHeartbeat: string | null; agencyCount: number; revenue: { mrr: number; arr: number }; engines: string[] }
}

interface VoiceData {
  recentCalls: Array<{ id: string; phoneNumber: string; direction: string; status: string; duration: number; cost: number; timestamp: string; assistant: string }>
  activeCall: any
  stats: { totalCalls: number; totalDurationMinutes: number; totalCost: number; avgDurationSeconds: number }
}

interface HealthData { ok: boolean; latencyMs: number; db: { ok: boolean }; redis: { ok: boolean } }

interface JobQueue {
  waiting: number; active: number; completed: number; failed: number
  jobs: Array<{ id: string; skill?: string; version?: string; status: string; createdAt?: string }>
}

interface ActivityEvent {
  id: string; text_preview: string; channel: string; timestamp: string; type: string
}

const TABS = [
  { key: 'command', label: 'Command Center' },
  { key: 'crm', label: 'CRM Overview' },
  { key: 'leads', label: 'Leads' },
  { key: 'pipeline', label: 'Pipeline' },
  { key: 'campaigns', label: 'Campaigns' },
]

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('command')
  const [olympus, setOlympus] = useState<OlympusStatus | null>(null)
  const [voice, setVoice] = useState<VoiceData | null>(null)
  const [health, setHealth] = useState<HealthData | null>(null)
  const [jobQueue, setJobQueue] = useState<JobQueue>({ waiting: 0, active: 0, completed: 0, failed: 0, jobs: [] })
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>([])
  const [callNumber, setCallNumber] = useState('')
  const [callStatus, setCallStatus] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchPanelData = useCallback(async () => {
    const [o, v, h, j, a] = await Promise.allSettled([
      fetch('/api/olympus/status').then(r => r.json()),
      fetch('/api/voice/history').then(r => r.json()),
      fetch('/api/health').then(r => r.json()),
      fetch('/api/jobs').then(r => r.json()),
      fetch('/api/audit').then(r => r.json()),
    ])
    if (o.status === 'fulfilled') setOlympus(o.value)
    if (v.status === 'fulfilled') setVoice(v.value)
    if (h.status === 'fulfilled') setHealth(h.value)
    if (j.status === 'fulfilled' && j.value) {
      setJobQueue({
        waiting: j.value.waiting ?? 0,
        active: j.value.active ?? 0,
        completed: j.value.completed ?? 0,
        failed: j.value.failed ?? 0,
        jobs: j.value.jobs ?? [],
      })
    }
    if (a.status === 'fulfilled' && a.value?.events) {
      setActivityFeed(a.value.events)
    }
  }, [])

  useEffect(() => { fetchPanelData(); const i = setInterval(fetchPanelData, 30000); return () => clearInterval(i) }, [fetchPanelData])

  const handleMakeCall = async () => {
    if (!callNumber.trim()) return
    setCallStatus('Initiating call...')
    try {
      const res = await fetch('/api/calling/calls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phoneNumber: callNumber.trim() }) })
      if (res.ok) { setCallStatus('Call initiated'); setCallNumber(''); setTimeout(() => setCallStatus(null), 3000) }
      else { const d = await res.json().catch(() => ({})); setCallStatus(`Failed: ${d.error || res.statusText}`) }
    } catch (err: any) { setCallStatus(`Error: ${err.message}`) }
  }

  const handleRefreshCodeGraph = async () => {
    setRefreshing(true)
    try {
      await fetch('/api/code-graph', { method: 'POST' }).catch(() => null)
      setTimeout(() => setRefreshing(false), 2000)
    } catch {
      setRefreshing(false)
    }
  }

  const fmtUptime = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return h > 0 ? `${h}h ${m}m` : `${m}m` }
  const fmtBytes = (b: number) => b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold ob-gradient-text">Command Center</h1>
          <p className="text-sm text-[#888]">Unified dashboard — systems, CRM, pipeline, and campaigns.</p>
        </div>
        <div className="flex gap-3">
          <A href="/zeus">Zeus Engine</A>
          <A href="/skill-tree">Skill Tree</A>
          <A href="/skills/new">Upload Skill</A>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-[#1e1e1e]">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              activeTab === tab.key ? 'border-blue-500 text-[#e5e5e5]' : 'border-transparent text-[#888] hover:text-[#e5e5e5] hover:border-[#555]'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'crm' && <CRMOverview />}
      {activeTab === 'leads' && <Leads />}
      {activeTab === 'pipeline' && <Pipeline />}
      {activeTab === 'campaigns' && <Campaigns />}

      {activeTab === 'command' && (
        <>
          {/* Olympus Hierarchy */}
          <AccountabilityScoreboard />

          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Olympus Hierarchy</h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="ob-glass rounded-xl p-5 ob-glow">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2"><span className="text-lg">&#9889;</span><span className="text-sm font-bold ob-gradient-text">ZEUS</span></div>
                  <Badge tone={olympus?.zeus.status === 'active' ? 'green' : 'red'}>{olympus?.zeus.status?.toUpperCase() || 'UNKNOWN'}</Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">{olympus?.zeus.role || 'Supreme Orchestrator'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Uptime</span><span className="font-mono text-[#e5e5e5]">{olympus ? fmtUptime(olympus.zeus.uptime) : '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Memory</span><span className="font-mono text-[#e5e5e5]">{olympus ? `${fmtBytes(olympus.zeus.memoryUsage)} / ${fmtBytes(olympus.zeus.memoryTotal)}` : '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Handlers</span><span className="font-mono text-[#e5e5e5]">{olympus?.zeus.handlers ?? '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">LLM</span><span className="font-mono text-[#e5e5e5]">{olympus ? `${olympus.zeus.config.provider}/${olympus.zeus.config.model}` : '--'}</span></div>
                </div>
              </div>
              <div className="ob-glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2"><span className="text-lg">&#127754;</span><span className="text-sm font-bold text-blue-400">POSEIDON</span></div>
                  <Badge tone={olympus?.poseidon.connected ? 'green' : 'yellow'}>{olympus?.poseidon.connected ? 'CONNECTED' : 'DISCONNECTED'}</Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">Client Portal Gateway</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Last Heartbeat</span><span className="font-mono text-[#e5e5e5]">{olympus?.poseidon.lastHeartbeat ? new Date(olympus.poseidon.lastHeartbeat).toLocaleTimeString() : '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Client Count</span><span className="font-mono text-[#e5e5e5]">{olympus?.poseidon.clientCount ?? '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Portal</span><span className="text-[#e5e5e5]">{olympus?.poseidon.portalUrl ? <a href={olympus.poseidon.portalUrl} className="text-blue-400 hover:underline">/portal</a> : '--'}</span></div>
                </div>
              </div>
              <div className="ob-glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2"><span className="text-lg">&#128293;</span><span className="text-sm font-bold text-orange-400">HADES</span></div>
                  <Badge tone={olympus?.hades.connected ? 'green' : 'yellow'}>{olympus?.hades.connected ? 'CONNECTED' : 'DISCONNECTED'}</Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-[#888]">Role</span><span className="text-[#e5e5e5]">Empire & Revenue Engine</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Last Heartbeat</span><span className="font-mono text-[#e5e5e5]">{olympus?.hades.lastHeartbeat ? new Date(olympus.hades.lastHeartbeat).toLocaleTimeString() : '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Agencies</span><span className="font-mono text-[#e5e5e5]">{olympus?.hades.agencyCount ?? '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Revenue</span><span className="font-mono text-[#e5e5e5]">{olympus ? `$${olympus.hades.revenue.mrr} MRR` : '--'}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Revenue Engines</span><span className="font-mono text-[#e5e5e5]">{olympus?.hades.engines.length ?? '--'}</span></div>
                </div>
              </div>
            </div>
          </section>

          {/* Voice + Claude Code side by side */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section>
              <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Voice System</h2>
              <div className="ob-glass rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { val: voice?.stats.totalCalls !== undefined ? voice.stats.totalCalls : '--', label: 'Calls' },
                    { val: voice?.stats.totalDurationMinutes !== undefined ? `${voice.stats.totalDurationMinutes}m` : '--m', label: 'Duration' },
                    { val: voice?.stats.totalCost !== undefined ? `$${voice.stats.totalCost}` : '$--', label: 'Cost' },
                    { val: voice?.stats.avgDurationSeconds !== undefined ? `${voice.stats.avgDurationSeconds}s` : '--s', label: 'Avg' },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <div className="text-lg font-bold text-[#e5e5e5]">{s.val}</div>
                      <div className="text-[10px] text-[#888] uppercase">{s.label}</div>
                    </div>
                  ))}
                </div>
                {voice?.activeCall && (
                  <div className="rounded-lg bg-green-900/20 border border-green-500/30 p-3">
                    <div className="flex items-center gap-2"><span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" /><span className="text-xs font-semibold text-green-400">ACTIVE CALL</span></div>
                    <div className="text-sm text-[#e5e5e5] mt-1">{voice.activeCall.phoneNumber}</div>
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-[#888] mb-2">Recent Calls</div>
                  {(voice?.recentCalls ?? []).length === 0 ? (
                    <div className="text-xs text-[#555] py-2">No call history yet.</div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {(voice?.recentCalls ?? []).slice(0, 8).map(call => (
                        <div key={call.id} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className={call.direction === 'inbound' ? 'text-green-400' : 'text-blue-400'}>{call.direction === 'inbound' ? '\u2199' : '\u2197'}</span>
                            <span className="font-mono text-[#e5e5e5]">{call.phoneNumber}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[#888]">{call.duration}s</span>
                            <Badge tone={call.status === 'completed' ? 'green' : call.status === 'failed' ? 'red' : 'yellow'}>{call.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 pt-2 border-t border-[#1e1e1e]">
                  <Input value={callNumber} onChange={e => setCallNumber(e.target.value)} placeholder="+1 (555) 000-0000" className="text-xs"
                    onKeyDown={e => e.key === 'Enter' && handleMakeCall()} />
                  <Button variant="primary" onClick={handleMakeCall} className="text-xs whitespace-nowrap">Make Call</Button>
                </div>
                {callStatus && <div className="text-xs text-[#888]">{callStatus}</div>}
              </div>
            </section>

            <section>
              <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Claude Code Activity</h2>
              <div className="ob-glass rounded-xl p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center"><Badge tone={health?.db?.ok ? 'green' : 'red'}>DB {health?.db?.ok ? 'OK' : 'DOWN'}</Badge></div>
                  <div className="text-center"><Badge tone={health?.redis?.ok ? 'green' : 'red'}>Redis {health?.redis?.ok ? 'OK' : 'DOWN'}</Badge></div>
                  <div className="text-center"><Badge tone={health?.ok ? 'green' : 'yellow'}>{health?.latencyMs ?? '--'}ms</Badge></div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#888] mb-2">Active Systems</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { name: 'Unified Frontdoor', on: health?.ok ?? false }, { name: 'Governor', on: health?.ok ?? false },
                      { name: 'KG-Runtime', on: true }, { name: 'Knowledge Base', on: true },
                      { name: 'Zeus Engine', on: olympus?.zeus.status === 'active' }, { name: 'Poseidon Portal', on: olympus?.poseidon.connected ?? false },
                      { name: 'AIOC Runtime', on: true }, { name: 'Control Center', on: true },
                    ].map(sys => (
                      <div key={sys.name} className="flex items-center gap-2 text-xs">
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${sys.on ? 'bg-green-500' : 'bg-[#555]'}`} />
                        <span className={sys.on ? 'text-[#e5e5e5]' : 'text-[#555]'}>{sys.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#888] mb-2">Engine Configuration</div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between"><span className="text-[#888]">LLM Provider</span><span className="font-mono text-[#e5e5e5]">{olympus?.zeus.config.provider ?? '--'}</span></div>
                    <div className="flex justify-between"><span className="text-[#888]">Model</span><span className="font-mono text-[#e5e5e5]">{olympus?.zeus.config.model ?? '--'}</span></div>
                    <div className="flex justify-between"><span className="text-[#888]">Handlers</span><span className="font-mono text-[#e5e5e5]">{olympus?.zeus.handlers ?? '--'}</span></div>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#1e1e1e]">
                  <div className="text-xs font-semibold text-[#888] mb-2">Codebase</div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-center">
                    <div><div className="font-bold text-[#e5e5e5]">9,080</div><div className="text-[10px] text-[#888]">Files</div></div>
                    <div><div className="font-bold text-[#e5e5e5]">511</div><div className="text-[10px] text-[#888]">Skills</div></div>
                    <div><div className="font-bold text-[#e5e5e5]">489</div><div className="text-[10px] text-[#888]">Modules</div></div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Quick Actions */}
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <A href="/calling" className="ob-glass rounded-xl p-4 text-center no-underline hover:no-underline hover:border-blue-500/50 transition-all block">
                <span className="text-2xl block mb-1">&#128222;</span><span className="text-xs font-semibold text-[#e5e5e5] block">Call Center</span><span className="text-[10px] text-[#888]">Manage calling campaigns</span>
              </A>
              {olympus?.poseidon.connected ? (
                <a href="/portal" className="ob-glass rounded-xl p-4 text-center no-underline hover:border-blue-500/50 transition-all block">
                  <span className="text-2xl block mb-1">&#127754;</span><span className="text-xs font-semibold text-[#e5e5e5] block">Poseidon Portal</span><span className="text-[10px] text-[#888]">Client self-service</span>
                </a>
              ) : (
                <div className="ob-glass rounded-xl p-4 text-center opacity-50"><span className="text-2xl block mb-1">&#127754;</span><span className="text-xs font-semibold text-[#e5e5e5] block">Poseidon Portal</span><span className="text-[10px] text-[#888]">Not connected</span></div>
              )}
              {olympus?.hades.connected ? (
                <A href="/zeus" className="ob-glass rounded-xl p-4 text-center no-underline hover:no-underline hover:border-orange-500/50 transition-all block">
                  <span className="text-2xl block mb-1">&#128293;</span><span className="text-xs font-semibold text-[#e5e5e5] block">Empire Dashboard</span><span className="text-[10px] text-[#888]">Revenue & agencies</span>
                </A>
              ) : (
                <div className="ob-glass rounded-xl p-4 text-center opacity-50"><span className="text-2xl block mb-1">&#128293;</span><span className="text-xs font-semibold text-[#e5e5e5] block">Empire Dashboard</span><span className="text-[10px] text-[#888]">No agencies yet</span></div>
              )}
              <button onClick={handleRefreshCodeGraph} disabled={refreshing} className="ob-glass rounded-xl p-4 text-center hover:border-purple-500/50 transition-all disabled:opacity-50">
                <span className="text-2xl block mb-1">{refreshing ? '\u23F3' : '\u26A1'}</span><span className="text-xs font-semibold text-[#e5e5e5] block">{refreshing ? 'Refreshing...' : 'Refresh Code Graph'}</span><span className="text-[10px] text-[#888]">Rebuild module index</span>
              </button>
            </div>
          </section>

          {/* Queue + Jobs */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="ob-glass rounded-xl p-4">
              <div className="text-sm font-semibold text-[#e5e5e5]">Queue</div>
              <div className="mt-2 text-sm space-y-1">
                {['waiting', 'active', 'failed', 'completed'].map(k => (
                  <div key={k} className="flex justify-between">
                    <span className="text-[#888]">{k}</span>
                    <span className="font-mono text-[#e5e5e5]">{jobQueue[k as keyof typeof jobQueue] as number}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[10px] text-[#555]">Polls every 30s.</div>
            </div>
            <div className="ob-glass rounded-xl p-4 lg:col-span-2">
              <div className="flex items-center justify-between"><div className="text-sm font-semibold text-[#e5e5e5]">Recent Jobs</div><A href="/jobs">View all</A></div>
              <div className="mt-2 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-[#888]"><tr><th className="p-2 text-xs">Skill</th><th className="p-2 text-xs">Version</th><th className="p-2 text-xs">Status</th><th className="p-2 text-xs">When</th></tr></thead>
                  <tbody>
                    {jobQueue.jobs.slice(0, 10).map((j) => (
                      <tr key={j.id} className="border-t border-[#1e1e1e]">
                        <td className="p-2 text-[#e5e5e5]">{j.skill ?? '--'}</td><td className="p-2 text-[#e5e5e5]">{j.version ?? '--'}</td>
                        <td className="p-2"><Badge tone={j.status === 'SUCCEEDED' ? 'green' : j.status === 'FAILED' ? 'red' : j.status === 'RUNNING' ? 'blue' : 'yellow'}>{j.status}</Badge></td>
                        <td className="p-2 text-xs text-[#888]">{j.createdAt ? new Date(j.createdAt).toLocaleString() : '--'}</td>
                      </tr>
                    ))}
                    {jobQueue.jobs.length === 0 && <tr><td className="p-4 text-[#555]" colSpan={4}>No jobs yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent Activity (replaces Recent Logs) */}
          <div className="ob-glass rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-[#e5e5e5]">Recent Activity</div>
              <A href="/logs">View logs</A>
            </div>
            <ul className="mt-2 space-y-1 text-xs">
              {activityFeed.length === 0 ? (
                <li className="text-[#555]">No recent activity.</li>
              ) : (
                activityFeed.slice(0, 15).map((evt) => (
                  <li key={evt.id} className="flex items-start justify-between gap-3 py-1 border-t border-[#1e1e1e] first:border-0">
                    <span className="text-[#888] shrink-0 uppercase tracking-wide" style={{ fontSize: '10px' }}>{evt.channel}</span>
                    <span className="flex-1 text-[#e5e5e5] truncate">{evt.text_preview}</span>
                    <span className="text-[#555] shrink-0">{new Date(evt.timestamp).toLocaleTimeString()}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
