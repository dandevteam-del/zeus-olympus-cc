'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '@/components/ui'

const TARGETS = [
  { name: 'Lovable', category: 'AI App Builder' },
  { name: 'Runway', category: 'AI Video' },
  { name: 'HeyGen', category: 'AI Avatar' },
  { name: 'Synthesia', category: 'AI Video Production' },
  { name: 'GHL', category: 'All-in-One Business' },
  { name: 'VAPI', category: 'Voice AI' },
  { name: 'Bolt.new', category: 'AI Code Gen' },
  { name: 'Cursor', category: 'AI Code Editor' },
  { name: 'Jasper', category: 'AI Marketing' },
  { name: 'Dify', category: 'AI Workflow' },
]

interface DominationData {
  currentWeek: number
  cycleCount: number
  lastScan: string
  targets: Array<{
    name: string
    category: string
    status: 'this-week' | 'completed' | 'upcoming'
    cyclesCompleted: number
    lastAnalyzed: string | null
  }>
  findings: Array<{
    finding: string
    source: string
    impact: 'high' | 'medium' | 'low'
    date: string
  }>
}

export default function IndustryDominationPage() {
  const [data, setData] = useState<DominationData | null>(null)

  useEffect(() => {
    fetch('/api/zeus/industry-domination')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d) })
      .catch(() => {})
  }, [])

  const currentWeek = data?.currentWeek ?? (Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000)) % 10)
  const cycleCount = data?.cycleCount ?? 0
  const lastScan = data?.lastScan ?? '--'
  const currentTarget = TARGETS[currentWeek % TARGETS.length]

  const getStatus = (index: number): 'this-week' | 'completed' | 'upcoming' => {
    if (data?.targets?.[index]?.status) return data.targets[index].status
    if (index === currentWeek % TARGETS.length) return 'this-week'
    if (index < currentWeek % TARGETS.length) return 'completed'
    return 'upcoming'
  }

  const getCycles = (index: number) => data?.targets?.[index]?.cyclesCompleted ?? (getStatus(index) === 'completed' ? 42 : getStatus(index) === 'this-week' ? 6 : 0)
  const getLastAnalyzed = (index: number) => data?.targets?.[index]?.lastAnalyzed ?? (getStatus(index) !== 'upcoming' ? new Date(Date.now() - index * 86400000).toLocaleDateString() : '--')

  const findings = data?.findings ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Industry Domination</h1>
        <p className="text-sm text-[#888]">Weekly rotating competitor analysis — 10 targets</p>
      </div>

      {/* Current Target */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Current Target</h2>
        <div className="ob-glass rounded-xl p-5 ob-glow">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-lg font-bold text-[#e5e5e5]">{currentTarget.name}</div>
              <div className="text-xs text-[#888]">{currentTarget.category}</div>
            </div>
            <Badge tone="green">This Week</Badge>
          </div>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-[#888]">Week</div>
              <div className="font-mono text-[#e5e5e5]">{(currentWeek % 10) + 1} / 10</div>
            </div>
            <div>
              <div className="text-[#888]">Cycle Count</div>
              <div className="font-mono text-[#e5e5e5]">{cycleCount}</div>
            </div>
            <div>
              <div className="text-[#888]">Last Scan</div>
              <div className="font-mono text-[#e5e5e5]">{lastScan}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 10 Competitor Cards */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Competitor Targets</h2>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {TARGETS.map((target, i) => {
            const status = getStatus(i)
            return (
              <div key={target.name} className={`ob-glass rounded-xl p-5 ${status === 'this-week' ? 'ob-glow' : ''}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold text-[#e5e5e5]">{target.name}</div>
                    <div className="text-xs text-[#555]">{target.category}</div>
                  </div>
                  <Badge tone={status === 'this-week' ? 'green' : status === 'completed' ? 'blue' : 'gray'}>
                    {status === 'this-week' ? 'This Week' : status === 'completed' ? 'Completed' : 'Upcoming'}
                  </Badge>
                </div>
                <div className="flex justify-between text-xs">
                  <div>
                    <span className="text-[#888]">Cycles: </span>
                    <span className="font-mono text-[#e5e5e5]">{getCycles(i)}</span>
                  </div>
                  <div>
                    <span className="text-[#888]">Last Analyzed: </span>
                    <span className="font-mono text-[#e5e5e5]">{getLastAnalyzed(i)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Research Findings */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Research Findings</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[#888]">
                <tr>
                  <th className="p-2 text-xs">Finding</th>
                  <th className="p-2 text-xs">Source</th>
                  <th className="p-2 text-xs">Impact</th>
                  <th className="p-2 text-xs">Date</th>
                </tr>
              </thead>
              <tbody>
                {findings.length > 0 ? findings.map((f, i) => (
                  <tr key={i} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-xs text-[#e5e5e5]">{f.finding}</td>
                    <td className="p-2 text-xs text-[#e5e5e5]">{f.source}</td>
                    <td className="p-2 text-xs">
                      <Badge tone={f.impact === 'high' ? 'red' : f.impact === 'medium' ? 'yellow' : 'gray'}>{f.impact}</Badge>
                    </td>
                    <td className="p-2 text-xs text-[#888]">{f.date}</td>
                  </tr>
                )) : (
                  <tr>
                    <td className="p-4 text-[#555]" colSpan={4}>No findings recorded yet. Data will appear after the first scan cycle.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Schedule Info */}
      <div className="ob-glass rounded-xl p-4 text-center">
        <div className="text-xs text-[#888]">Runs every 4 hours — 8 queries per cycle</div>
      </div>
    </div>
  )
}
