'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '../../components/ui'

interface RenderItem {
  id: string
  project: string
  status: string
  duration: string
  cost: number
  date: string
}

interface VideoForgeData {
  stats: { totalProjects: number; rendersComplete: number; inProgress: number; failed: number }
  recentRenders: RenderItem[]
  engines: { name: string; status: string }[]
}

const FALLBACK: VideoForgeData = {
  stats: { totalProjects: 0, rendersComplete: 0, inProgress: 0, failed: 0 },
  recentRenders: [],
  engines: [
    { name: 'Wave 1 — Remotion Core', status: 'active' },
    { name: 'Wave 2 — Audio Designer', status: 'active' },
    { name: 'Wave 3 — Quality Pipeline', status: 'inactive' },
  ],
}

export default function VideoForgePage() {
  const [data, setData] = useState<VideoForgeData>(FALLBACK)

  useEffect(() => {
    fetch('/api/video-forge/status')
      .then(r => r.json())
      .then(d => setData({ ...FALLBACK, ...d }))
      .catch(() => {})
  }, [])

  const stats = [
    { label: 'Total Projects', value: data.stats.totalProjects },
    { label: 'Renders Complete', value: data.stats.rendersComplete },
    { label: 'In Progress', value: data.stats.inProgress },
    { label: 'Failed', value: data.stats.failed },
  ]

  const statusTone = (s: string) => {
    const sl = s.toLowerCase()
    if (sl === 'complete' || sl === 'completed' || sl === 'done') return 'green' as const
    if (sl === 'rendering' || sl === 'in_progress' || sl === 'in progress') return 'yellow' as const
    if (sl === 'failed' || sl === 'error') return 'red' as const
    return 'gray' as const
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Video Forge</h1>
        <p className="text-sm text-[#888]">Video production pipeline — renders, templates, and engine status.</p>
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

      {/* Recent Renders */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Recent Renders</h2>
        <div className="ob-glass rounded-xl p-5 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#888]">
              <tr>
                <th className="p-2 text-xs">Project</th>
                <th className="p-2 text-xs">Status</th>
                <th className="p-2 text-xs">Duration</th>
                <th className="p-2 text-xs">Cost</th>
                <th className="p-2 text-xs">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.recentRenders.length === 0 ? (
                <tr><td className="p-4 text-[#555]" colSpan={5}>No renders yet.</td></tr>
              ) : (
                data.recentRenders.map(r => (
                  <tr key={r.id} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-[#e5e5e5]">{r.project}</td>
                    <td className="p-2"><Badge tone={statusTone(r.status)}>{r.status.toUpperCase()}</Badge></td>
                    <td className="p-2 text-[#e5e5e5] font-mono">{r.duration}</td>
                    <td className="p-2 text-[#e5e5e5] font-mono">${r.cost.toFixed(2)}</td>
                    <td className="p-2 text-xs text-[#888]">{new Date(r.date).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Actions + Engine Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Quick Actions</h2>
          <div className="ob-glass rounded-xl p-5 flex gap-3">
            <Button variant="primary">New Project</Button>
            <Button variant="secondary">View Templates</Button>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Engine Status</h2>
          <div className="ob-glass rounded-xl p-5 space-y-3">
            {(data.engines.length > 0 ? data.engines : FALLBACK.engines).map(e => (
              <div key={e.name} className="flex items-center justify-between text-sm">
                <span className="text-[#e5e5e5]">{e.name}</span>
                <Badge tone={e.status === 'active' ? 'green' : 'red'}>{e.status.toUpperCase()}</Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
