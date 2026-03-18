'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui'

const LEVELS = ['ALL', 'DEBUG', 'INFO', 'WARN', 'ERROR'] as const

export default function LogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [level, setLevel] = useState('ALL')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const limit = 50

  async function refresh() {
    const params = new URLSearchParams()
    if (level !== 'ALL') params.set('level', level)
    if (q) params.set('q', q)
    params.set('limit', String(limit))
    params.set('offset', String(page * limit))
    const res = await fetch(`/api/logs?${params}`)
    const json = await res.json()
    if (res.ok) {
      setLogs(json.logs || [])
      setTotal(json.total || 0)
    }
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 8000)
    return () => clearInterval(t)
  }, [level, q, page])

  const totalPages = Math.ceil(total / limit)

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold ob-gradient-text">Logs</h1>
          <p className="text-sm text-[#888]">{total} log entries</p>
        </div>
        <button onClick={refresh} className="rounded-lg ob-gradient-bg px-3 py-2 text-sm text-white">
          Refresh
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <div className="flex rounded-lg border border-[#1e1e1e] text-xs">
          {LEVELS.map(l => (
            <button
              key={l}
              onClick={() => { setLevel(l); setPage(0) }}
              className={`px-3 py-1.5 transition first:rounded-l-lg last:rounded-r-lg ${
                level === l ? 'ob-gradient-bg text-white' : 'text-[#888] hover:bg-[#1a1a1a]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={e => { setQ(e.target.value); setPage(0) }}
          placeholder="Search logs..."
          className="w-64 rounded-lg border border-[#1e1e1e] bg-[#111] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-[#1e1e1e] bg-[#111]">
        <table className="w-full text-sm">
          <thead className="bg-[#0e0e0e] text-left text-[#888]">
            <tr>
              <th className="p-3 w-[140px]">Time</th>
              <th className="p-3 w-[80px]">Level</th>
              <th className="p-3">Message</th>
              <th className="p-3 w-[200px]">Meta</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id} className="border-t border-[#1e1e1e] align-top hover:bg-[#1a1a1a] transition">
                <td className="p-3 text-xs text-[#666] whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="p-3">
                  <Badge tone={
                    log.level === 'ERROR' ? 'red' :
                    log.level === 'WARN' ? 'yellow' :
                    log.level === 'DEBUG' ? 'gray' : 'blue'
                  }>
                    {log.level}
                  </Badge>
                </td>
                <td className="p-3 text-[#e5e5e5] font-mono text-xs break-all">{log.message}</td>
                <td className="p-3 text-xs text-[#666] font-mono truncate max-w-[200px]">
                  {log.metaJson && Object.keys(log.metaJson).length > 0
                    ? JSON.stringify(log.metaJson).slice(0, 80)
                    : '—'}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-[#666] text-center">No logs found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-3 flex items-center gap-2 text-sm text-[#888]">
          <button
            disabled={page === 0}
            onClick={() => setPage(p => p - 1)}
            className="rounded px-2 py-1 hover:bg-[#1a1a1a] disabled:opacity-30"
          >
            Prev
          </button>
          <span>Page {page + 1} of {totalPages}</span>
          <button
            disabled={page >= totalPages - 1}
            onClick={() => setPage(p => p + 1)}
            className="rounded px-2 py-1 hover:bg-[#1a1a1a] disabled:opacity-30"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
