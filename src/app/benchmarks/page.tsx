'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '@/components/ui'

const PIPEBENCH_DIMENSIONS = [
  'Routing Accuracy', 'Tool Gate', 'Delivery Rate', 'Error Recovery',
  'Fallback Reliability', 'Security', 'Cost Efficiency', 'SLA Compliance',
  'Integration Health', 'Regression Score',
]

interface BenchmarkData {
  agentGym: {
    score: number | null
    tasksRun: number
    passed: number
    failed: number
    avgDuration: string
    lastRun: string | null
  }
  pipeBench: {
    score: number | null
    certified: boolean
    testsRun: number
    passed: number
    failed: number
    lastRun: string | null
    dimensions: Record<string, number>
  }
  failures: Array<{
    testId: string
    testName: string
    severity: 'critical' | 'high' | 'medium' | 'low'
    failedAssertions: string
    date: string
  }>
}

export default function BenchmarksPage() {
  const [data, setData] = useState<BenchmarkData | null>(null)
  const [runningGym, setRunningGym] = useState(false)
  const [runningPipe, setRunningPipe] = useState(false)

  useEffect(() => {
    fetch('/api/zeus/benchmarks')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d) })
      .catch(() => {})
  }, [])

  const gym = data?.agentGym
  const pipe = data?.pipeBench
  const failures = data?.failures ?? []

  const handleRunGym = async () => {
    setRunningGym(true)
    try { await fetch('/api/zeus/benchmarks/run-gym', { method: 'POST' }).catch(() => {}) } catch {}
    setTimeout(() => setRunningGym(false), 3000)
  }

  const handleRunPipe = async () => {
    setRunningPipe(true)
    try { await fetch('/api/zeus/benchmarks/run-pipe', { method: 'POST' }).catch(() => {}) } catch {}
    setTimeout(() => setRunningPipe(false), 3000)
  }

  const getDimensionScore = (dim: string) => pipe?.dimensions?.[dim] ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Benchmarks</h1>
        <p className="text-sm text-[#888]">Agent Gym + PipeBench nightly scores</p>
      </div>

      {/* Two main sections side by side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Agent Gym */}
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Agent Gym</h2>
          <div className="ob-glass rounded-xl p-5 ob-glow space-y-4">
            <div className="text-center">
              <div className="text-5xl font-bold ob-gradient-text">{gym?.score ?? '--'}</div>
              <div className="text-xs text-[#888] mt-1">/ 100</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex justify-between"><span className="text-[#888]">Tasks Run</span><span className="font-mono text-[#e5e5e5]">{gym?.tasksRun ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Passed</span><span className="font-mono text-green-400">{gym?.passed ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Failed</span><span className="font-mono text-red-400">{gym?.failed ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Avg Duration</span><span className="font-mono text-[#e5e5e5]">{gym?.avgDuration ?? '--'}</span></div>
            </div>
            <div className="text-xs text-[#555] border-t border-[#1e1e1e] pt-3">
              <div className="flex justify-between"><span>Last Run</span><span className="font-mono">{gym?.lastRun ?? '--'}</span></div>
              <div className="flex justify-between mt-1"><span>Schedule</span><span>Daily 2:00 AM — 250 tasks</span></div>
            </div>
            <Button variant="secondary" onClick={handleRunGym} disabled={runningGym} className="w-full">
              {runningGym ? 'Starting...' : 'Run Now'}
            </Button>
          </div>
        </section>

        {/* PipeBench */}
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">PipeBench</h2>
          <div className="ob-glass rounded-xl p-5 ob-glow space-y-4">
            <div className="text-center">
              <div className="text-5xl font-bold ob-gradient-text">{pipe?.score ?? '--'}</div>
              <div className="text-xs text-[#888] mt-1">/ 100</div>
              <div className="mt-2">
                <Badge tone={(pipe?.score ?? 0) >= 85 ? 'green' : 'red'}>
                  {(pipe?.score ?? 0) >= 85 ? 'CERTIFIED' : 'NOT CERTIFIED'}
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex justify-between"><span className="text-[#888]">Tests Run</span><span className="font-mono text-[#e5e5e5]">{pipe?.testsRun ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Passed</span><span className="font-mono text-green-400">{pipe?.passed ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Failed</span><span className="font-mono text-red-400">{pipe?.failed ?? '--'}</span></div>
              <div className="flex justify-between"><span className="text-[#888]">Score</span><span className="font-mono text-[#e5e5e5]">{pipe?.score ?? '--'}%</span></div>
            </div>
            <div className="text-xs text-[#555] border-t border-[#1e1e1e] pt-3">
              <div className="flex justify-between"><span>Last Run</span><span className="font-mono">{pipe?.lastRun ?? '--'}</span></div>
              <div className="flex justify-between mt-1"><span>Schedule</span><span>Daily 2:30 AM — 150+ tests</span></div>
            </div>
            <Button variant="secondary" onClick={handleRunPipe} disabled={runningPipe} className="w-full">
              {runningPipe ? 'Starting...' : 'Run Now'}
            </Button>
          </div>
        </section>
      </div>

      {/* Score Breakdown */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">PipeBench Score Breakdown</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="space-y-3">
            {PIPEBENCH_DIMENSIONS.map(dim => {
              const score = getDimensionScore(dim)
              return (
                <div key={dim} className="flex items-center gap-3">
                  <div className="w-36 text-xs text-[#888] shrink-0">{dim}</div>
                  <div className="flex-1 h-2 rounded-full bg-[#1e1e1e] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${score >= 70 ? 'bg-green-500' : score >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <div className="w-8 text-xs font-mono text-[#e5e5e5] text-right">{score || '--'}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Recent Failures */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Recent Failures</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[#888]">
                <tr>
                  <th className="p-2 text-xs">Test ID</th>
                  <th className="p-2 text-xs">Test Name</th>
                  <th className="p-2 text-xs">Severity</th>
                  <th className="p-2 text-xs">Failed Assertions</th>
                  <th className="p-2 text-xs">Date</th>
                </tr>
              </thead>
              <tbody>
                {failures.length > 0 ? failures.map((f, i) => (
                  <tr key={i} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-xs font-mono text-[#e5e5e5]">{f.testId}</td>
                    <td className="p-2 text-xs text-[#e5e5e5]">{f.testName}</td>
                    <td className="p-2 text-xs">
                      <Badge tone={f.severity === 'critical' ? 'red' : f.severity === 'high' ? 'yellow' : 'gray'}>{f.severity}</Badge>
                    </td>
                    <td className="p-2 text-xs text-[#888]">{f.failedAssertions}</td>
                    <td className="p-2 text-xs text-[#888]">{f.date}</td>
                  </tr>
                )) : (
                  <tr>
                    <td className="p-4 text-[#555]" colSpan={5}>No failures recorded. Data will appear after nightly benchmark runs.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
