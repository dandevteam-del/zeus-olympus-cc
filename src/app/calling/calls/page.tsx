'use client'

import { useState, useEffect } from 'react'
import { Badge } from '@/components/ui'

type Call = {
  id: string
  toNumber: string
  fromNumber: string | null
  status: string
  outcome: string | null
  initiatedAt: string
  durationMs: number | null
  summary: string | null
  profileId: string
  profile: { name: string }
}

export default function CallsPage() {
  const [calls, setCalls] = useState<Call[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selectedCall, setSelectedCall] = useState<any>(null)

  const loadCalls = (p: number) => {
    setLoading(true)
    fetch(`/api/calling/calls?page=${p}&limit=25`)
      .then(r => r.json())
      .then(d => {
        setCalls(d.calls ?? [])
        setTotal(d.pagination?.total ?? 0)
        setPage(p)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadCalls(1) }, [])

  const loadCallDetail = async (id: string) => {
    const res = await fetch(`/api/calling/calls/${id}`)
    const d = await res.json()
    setSelectedCall(d.call)
  }

  const statusTone = (s: string): 'green' | 'yellow' | 'red' | 'blue' | 'gray' => {
    switch (s) {
      case 'COMPLETED': return 'green'
      case 'ANSWERED': return 'blue'
      case 'RINGING': return 'yellow'
      case 'INITIATED': return 'yellow'
      case 'FAILED': return 'red'
      default: return 'gray'
    }
  }

  const outcomeTone = (o: string | null): 'green' | 'yellow' | 'red' | 'blue' | 'gray' => {
    if (!o) return 'gray'
    switch (o) {
      case 'BOOKED': return 'green'
      case 'FOLLOW_UP': case 'CALLBACK_REQUESTED': return 'blue'
      case 'NOT_INTERESTED': return 'yellow'
      case 'DNC_REQUESTED': case 'CALL_ERROR': return 'red'
      default: return 'gray'
    }
  }

  const formatDuration = (ms: number | null) => {
    if (!ms) return '-'
    const s = Math.round(ms / 1000)
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Call History</h2>
          <span className="text-xs text-gray-400">{total} total calls</span>
        </div>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase">
                  <th className="pb-2">To</th>
                  <th className="pb-2">Profile</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Outcome</th>
                  <th className="pb-2">Duration</th>
                  <th className="pb-2">Time</th>
                </tr>
              </thead>
              <tbody>
                {calls.map(c => (
                  <tr
                    key={c.id}
                    onClick={() => loadCallDetail(c.id)}
                    className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="py-2 font-mono text-gray-900">{c.toNumber}</td>
                    <td className="py-2 text-gray-500">{c.profile?.name}</td>
                    <td className="py-2"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                    <td className="py-2">
                      {c.outcome && <Badge tone={outcomeTone(c.outcome)}>{c.outcome.replace(/_/g, ' ')}</Badge>}
                    </td>
                    <td className="py-2 text-gray-500">{formatDuration(c.durationMs)}</td>
                    <td className="py-2 text-xs text-gray-400">{new Date(c.initiatedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex gap-2 mt-4">
              <button disabled={page <= 1} onClick={() => loadCalls(page - 1)}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50">Prev</button>
              <span className="px-3 py-1 text-sm text-gray-500">Page {page}</span>
              <button disabled={calls.length < 25} onClick={() => loadCalls(page + 1)}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50">Next</button>
            </div>
          </>
        )}
      </div>

      {/* Call detail sidebar */}
      <div>
        {selectedCall ? (
          <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">Call Detail</h3>
            <div className="text-xs space-y-1">
              <p><span className="text-gray-500">To:</span> <span className="font-mono">{selectedCall.toNumber}</span></p>
              <p><span className="text-gray-500">From:</span> <span className="font-mono">{selectedCall.fromNumber ?? '-'}</span></p>
              <p><span className="text-gray-500">Status:</span> {selectedCall.status}</p>
              <p><span className="text-gray-500">Outcome:</span> {selectedCall.outcome ?? '-'}</p>
              <p><span className="text-gray-500">Duration:</span> {formatDuration(selectedCall.durationMs)}</p>
            </div>
            {selectedCall.summary && (
              <div>
                <h4 className="text-xs font-medium text-gray-500">Summary</h4>
                <p className="text-sm text-gray-700 mt-1">{selectedCall.summary}</p>
              </div>
            )}
            {selectedCall.transcript && (
              <div>
                <h4 className="text-xs font-medium text-gray-500">Transcript</h4>
                <pre className="mt-1 text-xs text-gray-600 bg-gray-50 rounded p-2 max-h-96 overflow-y-auto whitespace-pre-wrap">
                  {typeof selectedCall.transcript === 'string'
                    ? selectedCall.transcript
                    : JSON.stringify(selectedCall.transcript, null, 2)}
                </pre>
              </div>
            )}
            {selectedCall.recordingUrl && (
              <div>
                <h4 className="text-xs font-medium text-gray-500">Recording</h4>
                <audio controls className="mt-1 w-full" src={selectedCall.recordingUrl} />
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-400">Click a call to view details</p>
          </div>
        )}
      </div>
    </div>
  )
}
