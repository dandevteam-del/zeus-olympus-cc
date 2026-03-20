'use client'

import { useEffect, useState } from 'react'

type Job = {
  id: string
  name?: string
  skill?: { name?: string }
  skillId?: string
  skillVersion?: { versionNumber?: number }
  status: string
  createdAt?: string
  startedAt?: string
  completedAt?: string
  duration?: number
  errorText?: string
  error?: string
  input?: any
  output?: any
  result?: any
}

const STATUS_FILTERS = ['all', 'waiting', 'active', 'completed', 'failed'] as const
type StatusFilter = (typeof STATUS_FILTERS)[number]

const STATUS_BADGE: Record<string, string> = {
  SUCCEEDED: 'bg-green-900/40 text-green-400',
  COMPLETED: 'bg-green-900/40 text-green-400',
  DONE: 'bg-green-900/40 text-green-400',
  FAILED: 'bg-red-900/40 text-red-400',
  ERROR: 'bg-red-900/40 text-red-400',
  RUNNING: 'bg-blue-900/40 text-blue-400',
  ACTIVE: 'bg-blue-900/40 text-blue-400',
  PENDING: 'bg-yellow-900/40 text-yellow-400',
  WAITING: 'bg-yellow-900/40 text-yellow-400',
  QUEUED: 'bg-yellow-900/40 text-yellow-400',
}

function normalizeFilter(status: string): StatusFilter {
  const s = (status ?? '').toLowerCase()
  if (['waiting', 'pending', 'queued'].includes(s)) return 'waiting'
  if (['active', 'running', 'processing'].includes(s)) return 'active'
  if (['completed', 'succeeded', 'done', 'success'].includes(s)) return 'completed'
  if (['failed', 'error', 'errored'].includes(s)) return 'failed'
  return 'waiting'
}

function formatDuration(ms?: number): string {
  if (!ms) return '—'
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${(ms / 60000).toFixed(1)}m`
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [counts, setCounts] = useState({ waiting: 0, active: 0, completed: 0, failed: 0 })
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [retrying, setRetrying] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)

  async function refresh() {
    try {
      const res = await fetch('/api/jobs')
      const json = await res.json()
      if (res.ok) {
        setJobs(json.jobs || [])
        setCounts({ waiting: json.waiting || 0, active: json.active || 0, completed: json.completed || 0, failed: json.failed || 0 })
      }
    } catch { /* offline */ }
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 5000)
    return () => clearInterval(t)
  }, [])

  async function handleRetry(jobId: string) {
    setRetrying(jobId)
    try {
      await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retry', jobId }),
      })
      await refresh()
    } catch { /* */ }
    setRetrying(null)
  }

  async function handleClear() {
    setClearing(true)
    try {
      await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' }),
      })
      await refresh()
    } catch { /* */ }
    setClearing(false)
  }

  const filtered = filter === 'all' ? jobs : jobs.filter(j => normalizeFilter(j.status) === filter)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#e5e5e5]">Jobs</h1>
          <p className="text-sm text-[#555]">Job queue and execution history</p>
        </div>
        {counts.completed > 0 && (
          <button
            onClick={handleClear}
            disabled={clearing}
            className="px-3 py-1.5 text-xs rounded bg-[#1a1a1a] text-[#888] hover:text-[#e5e5e5] border border-[#2a2a2a] hover:border-[#444] transition-colors disabled:opacity-50"
          >
            {clearing ? 'Clearing...' : 'Clear Completed'}
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {(['waiting', 'active', 'completed', 'failed'] as const).map(key => (
          <div key={key} className="ob-glass rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-[#e5e5e5]">{counts[key]}</p>
            <p className="text-xs text-[#555] uppercase tracking-wide mt-1 capitalize">{key}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-[#111] rounded-lg p-1">
        {STATUS_FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs rounded capitalize transition-colors ${
              filter === f ? 'bg-[#1a1a1a] text-[#e5e5e5]' : 'text-[#555] hover:text-[#888]'
            }`}
          >
            {f} {f !== 'all' ? `(${counts[f as keyof typeof counts] || 0})` : `(${jobs.length})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="ob-glass rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[#555] text-xs uppercase tracking-wide border-b border-[#1e1e1e]">
              <th className="p-3">Name</th>
              <th className="p-3">Status</th>
              <th className="p-3">Started</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Error</th>
              <th className="p-3 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1e1e1e]">
            {filtered.map(j => {
              const name = j.name || j.skill?.name || j.id
              const isFailed = normalizeFilter(j.status) === 'failed'
              const isSelected = selectedJob?.id === j.id
              return (
                <tr
                  key={j.id}
                  onClick={() => setSelectedJob(isSelected ? null : j)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <td className="p-3 text-[#e5e5e5]">{name}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-xs rounded ${STATUS_BADGE[j.status?.toUpperCase()] || 'bg-[#222] text-[#888]'}`}>
                      {j.status}
                    </span>
                  </td>
                  <td className="p-3 text-[#888] text-xs">
                    {j.createdAt ? new Date(j.createdAt).toLocaleString() : '—'}
                  </td>
                  <td className="p-3 text-[#888] text-xs">{formatDuration(j.duration)}</td>
                  <td className="p-3 text-red-400 text-xs truncate max-w-[200px]">
                    {j.errorText || j.error || ''}
                  </td>
                  <td className="p-3">
                    {isFailed && (
                      <button
                        onClick={e => { e.stopPropagation(); handleRetry(j.id) }}
                        disabled={retrying === j.id}
                        className="px-2 py-1 text-xs rounded bg-blue-900/30 text-blue-400 hover:bg-blue-900/50 transition-colors disabled:opacity-50"
                      >
                        {retrying === j.id ? 'Retrying...' : 'Retry'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#555] text-sm">
                  {filter === 'all' ? 'No jobs yet.' : `No ${filter} jobs.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail panel */}
      {selectedJob && (
        <div className="ob-glass rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#e5e5e5]">
              Job Detail: {selectedJob.name || selectedJob.skill?.name || selectedJob.id}
            </h2>
            <button onClick={() => setSelectedJob(null)} className="text-xs text-[#555] hover:text-[#888]">
              Close
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-0.5">Status</p>
              <span className={`px-2 py-0.5 text-xs rounded ${STATUS_BADGE[selectedJob.status?.toUpperCase()] || 'bg-[#222] text-[#888]'}`}>
                {selectedJob.status}
              </span>
            </div>
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-0.5">Duration</p>
              <p className="text-[#e5e5e5]">{formatDuration(selectedJob.duration)}</p>
            </div>
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-0.5">Started</p>
              <p className="text-[#e5e5e5] text-xs">{selectedJob.createdAt ? new Date(selectedJob.createdAt).toLocaleString() : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-0.5">Completed</p>
              <p className="text-[#e5e5e5] text-xs">{selectedJob.completedAt ? new Date(selectedJob.completedAt).toLocaleString() : '—'}</p>
            </div>
          </div>

          {(selectedJob.errorText || selectedJob.error) && (
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-1">Error</p>
              <pre className="text-xs text-red-400 bg-[#1a1a1a] rounded p-3 overflow-x-auto whitespace-pre-wrap">
                {selectedJob.errorText || selectedJob.error}
              </pre>
            </div>
          )}

          {selectedJob.input && (
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-1">Input</p>
              <pre className="text-xs text-[#888] bg-[#1a1a1a] rounded p-3 overflow-x-auto max-h-40">
                {typeof selectedJob.input === 'string' ? selectedJob.input : JSON.stringify(selectedJob.input, null, 2)}
              </pre>
            </div>
          )}

          {(selectedJob.output || selectedJob.result) && (
            <div>
              <p className="text-xs text-[#555] uppercase tracking-wide mb-1">Output</p>
              <pre className="text-xs text-[#888] bg-[#1a1a1a] rounded p-3 overflow-x-auto max-h-40">
                {(() => {
                  const val = selectedJob.output || selectedJob.result
                  return typeof val === 'string' ? val : JSON.stringify(val, null, 2)
                })()}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
