'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui'

const CATEGORIES = [
  'AI Agents', 'Voice AI', 'Browser Automation', 'Document Intelligence',
  'Video Production', 'Code Generation', 'Data Analysis', 'Marketing Automation',
  'CRM/Sales', 'Legal/Compliance', 'Financial Ops', 'HR/Recruiting',
  'Customer Support', 'IoT/Hardware', 'Security', 'Research',
  'Education', 'Healthcare',
]

const DEFAULT_SCORES: Record<string, number> = {
  'AI Agents': 82, 'Voice AI': 75, 'Browser Automation': 68, 'Document Intelligence': 45,
  'Video Production': 60, 'Code Generation': 72, 'Data Analysis': 55, 'Marketing Automation': 65,
  'CRM/Sales': 58, 'Legal/Compliance': 35, 'Financial Ops': 40, 'HR/Recruiting': 48,
  'Customer Support': 62, 'IoT/Hardware': 15, 'Security': 42, 'Research': 70,
  'Education': 30, 'Healthcare': 20,
}

const CRON_JOBS = [
  { name: 'tracker', interval: '6h' },
  { name: 'gap-scanner', interval: '12h' },
  { name: 'doc-sweep', interval: '2h' },
  { name: 'self-evolution', interval: '8h' },
  { name: 'daily-report', interval: '6AM' },
  { name: 'fin-data', interval: '4h' },
]

interface HitmanData {
  overallScore: number
  categories: Record<string, { score: number; status: string }>
  cronJobs: Array<{ name: string; lastRun: string; nextRun: string }>
}

export default function EconomicHitmanPage() {
  const [data, setData] = useState<HitmanData | null>(null)

  useEffect(() => {
    fetch('/api/zeus/economic-hitman')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d) })
      .catch(() => {})
  }, [])

  const overallScore = data?.overallScore ?? 55

  const getScore = (cat: string) => data?.categories?.[cat]?.score ?? DEFAULT_SCORES[cat] ?? 0
  const getStatus = (cat: string): string => {
    if (data?.categories?.[cat]?.status) return data.categories[cat].status
    const s = getScore(cat)
    return s >= 60 ? 'Active' : s >= 30 ? 'Building' : 'Gap'
  }

  const scoreColor = (s: number) => s >= 70 ? 'bg-green-500' : s >= 40 ? 'bg-yellow-500' : 'bg-red-500'
  const scoreBarBg = (s: number) => s >= 70 ? 'bg-green-500/20' : s >= 40 ? 'bg-yellow-500/20' : 'bg-red-500/20'

  const gaps = CATEGORIES.filter(c => getScore(c) < 50).sort((a, b) => getScore(a) - getScore(b))

  const dailyBars = [42, 48, 51, 53, 55, 55]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Economic Hitman</h1>
        <p className="text-sm text-[#888]">2028 GIC displacement capability tracker</p>
      </div>

      {/* Overall Score */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Overall Displacement Score</h2>
        <div className="ob-glass rounded-xl p-5 ob-glow">
          <div className="flex items-center gap-6">
            <div className="text-5xl font-bold ob-gradient-text">{overallScore}%</div>
            <div className="flex-1">
              <div className="w-full h-3 rounded-full bg-[#1e1e1e] overflow-hidden">
                <div className={`h-full rounded-full ${scoreColor(overallScore)} transition-all`} style={{ width: `${overallScore}%` }} />
              </div>
              <div className="flex justify-between text-xs text-[#555] mt-1">
                <span>0</span>
                <span>Target: 100</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 18 Displacement Categories */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Displacement Categories</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(cat => {
            const score = getScore(cat)
            const status = getStatus(cat)
            return (
              <div key={cat} className="ob-glass rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold text-[#e5e5e5]">{cat}</div>
                  <Badge tone={status === 'Active' ? 'green' : status === 'Building' ? 'yellow' : 'red'}>{status}</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className={`w-full h-2 rounded-full ${scoreBarBg(score)} overflow-hidden`}>
                      <div className={`h-full rounded-full ${scoreColor(score)} transition-all`} style={{ width: `${score}%` }} />
                    </div>
                  </div>
                  <div className="text-xs font-mono text-[#e5e5e5] w-8 text-right">{score}</div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Gap Analysis */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Gap Analysis (Score &lt; 50)</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[#888]">
                <tr>
                  <th className="p-2 text-xs">Category</th>
                  <th className="p-2 text-xs">Score</th>
                  <th className="p-2 text-xs">Status</th>
                  <th className="p-2 text-xs">Priority</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map(cat => (
                  <tr key={cat} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-xs text-[#e5e5e5]">{cat}</td>
                    <td className="p-2 text-xs font-mono text-[#e5e5e5]">{getScore(cat)}</td>
                    <td className="p-2 text-xs"><Badge tone="red">{getStatus(cat)}</Badge></td>
                    <td className="p-2 text-xs">
                      <Badge tone={getScore(cat) < 25 ? 'red' : 'yellow'}>{getScore(cat) < 25 ? 'Critical' : 'High'}</Badge>
                    </td>
                  </tr>
                ))}
                {gaps.length === 0 && (
                  <tr><td className="p-4 text-[#555]" colSpan={4}>No gaps — all categories above 50.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Cron Jobs */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Cron Jobs</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CRON_JOBS.map(job => {
            const cronData = data?.cronJobs?.find(c => c.name === job.name)
            return (
              <div key={job.name} className="ob-glass rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold text-[#e5e5e5]">{job.name}</div>
                  <Badge tone="blue">{job.interval}</Badge>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#888]">Last Run</span>
                    <span className="font-mono text-[#e5e5e5]">{cronData?.lastRun ?? '--'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#888]">Next Run</span>
                    <span className="font-mono text-[#e5e5e5]">{cronData?.nextRun ?? '--'}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Daily Progress */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Daily Progress (Last 6 Days)</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="flex items-end gap-2 h-24">
            {dailyBars.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="text-[10px] font-mono text-[#888]">{val}%</div>
                <div className="w-full rounded-t" style={{ height: `${val}%`, background: `linear-gradient(to top, #3b82f6, #8b5cf6)` }} />
                <div className="text-[10px] text-[#555]">D-{5 - i}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
