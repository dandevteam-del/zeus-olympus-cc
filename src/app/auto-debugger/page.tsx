'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '../../components/ui'

interface FixItem {
  id: string
  file: string
  description: string
  tier: string
  status: string
  date: string
}

interface DebuggerData {
  running: boolean
  stats: { totalFixes: number; applied: number; pending: number; failed: number }
  recentFixes: FixItem[]
}

const FALLBACK: DebuggerData = {
  running: false,
  stats: { totalFixes: 0, applied: 0, pending: 0, failed: 0 },
  recentFixes: [],
}

export default function AutoDebuggerPage() {
  const [data, setData] = useState<DebuggerData>(FALLBACK)
  const [sweepStatus, setSweepStatus] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/auto-debugger/stats')
      .then(r => r.json())
      .then(d => setData({ ...FALLBACK, ...d }))
      .catch(() => {})
  }, [])

  const triggerSweep = async () => {
    setSweepStatus('Triggering sweep...')
    try {
      const res = await fetch('/api/auto-debugger/sweep', { method: 'POST' })
      if (res.ok) {
        setSweepStatus('Sweep triggered successfully')
        setTimeout(() => setSweepStatus(null), 3000)
      } else {
        const d = await res.json().catch(() => ({}))
        setSweepStatus(`Failed: ${d.error || res.statusText}`)
      }
    } catch (err: any) {
      setSweepStatus(`Error: ${err.message}`)
    }
  }

  const tierTone = (tier: string) => {
    const t = tier.toUpperCase()
    if (t === 'GREEN') return 'green' as const
    if (t === 'YELLOW') return 'yellow' as const
    if (t === 'RED') return 'red' as const
    return 'gray' as const
  }

  const statusTone = (s: string) => {
    const sl = s.toLowerCase()
    if (sl === 'applied' || sl === 'fixed') return 'green' as const
    if (sl === 'pending') return 'yellow' as const
    if (sl === 'failed') return 'red' as const
    return 'gray' as const
  }

  const stats = [
    { label: 'Total Fixes', value: data.stats.totalFixes },
    { label: 'Applied', value: data.stats.applied },
    { label: 'Pending', value: data.stats.pending },
    { label: 'Failed', value: data.stats.failed },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold ob-gradient-text">Autonomous Debugger</h1>
          <p className="text-sm text-[#888]">Automated code scanning, fix detection, and application.</p>
        </div>
        <Badge tone={data.running ? 'green' : 'red'}>{data.running ? 'RUNNING' : 'STOPPED'}</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(s => (
          <div key={s.label} className="ob-glass rounded-xl p-5 text-center">
            <div className="text-2xl font-bold text-[#e5e5e5]">{s.value}</div>
            <div className="text-[10px] text-[#888] uppercase tracking-wider mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Fixes */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Recent Fixes</h2>
        <div className="ob-glass rounded-xl p-5 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#888]">
              <tr>
                <th className="p-2 text-xs">File</th>
                <th className="p-2 text-xs">Description</th>
                <th className="p-2 text-xs">Tier</th>
                <th className="p-2 text-xs">Status</th>
                <th className="p-2 text-xs">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.recentFixes.length === 0 ? (
                <tr><td className="p-4 text-[#555]" colSpan={5}>No fixes recorded yet.</td></tr>
              ) : (
                data.recentFixes.map(f => (
                  <tr key={f.id} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-[#e5e5e5] font-mono text-xs">{f.file}</td>
                    <td className="p-2 text-[#e5e5e5]">{f.description}</td>
                    <td className="p-2"><Badge tone={tierTone(f.tier)}>{f.tier.toUpperCase()}</Badge></td>
                    <td className="p-2"><Badge tone={statusTone(f.status)}>{f.status.toUpperCase()}</Badge></td>
                    <td className="p-2 text-xs text-[#888]">{new Date(f.date).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Actions + Schedule */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Actions</h2>
          <div className="ob-glass rounded-xl p-5 space-y-3">
            <div className="flex gap-3">
              <Button variant="primary" onClick={triggerSweep}>Trigger Sweep</Button>
              <Button variant="secondary">View Digests</Button>
            </div>
            {sweepStatus && <div className="text-xs text-[#888]">{sweepStatus}</div>}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Schedule</h2>
          <div className="ob-glass rounded-xl p-5 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-[#888]">Real-time scan</span>
              <span className="text-[#e5e5e5] font-mono">every 5 min</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#888]">Nightly sweep</span>
              <span className="text-[#e5e5e5] font-mono">2:45 AM</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
