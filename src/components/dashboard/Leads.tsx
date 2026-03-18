'use client'

import { useState, useEffect, useCallback } from 'react'

type Lead = {
  id: string; firstName: string; lastName?: string; email?: string; phone?: string
  company?: string; title?: string; industry?: string; stage: string
  campaign_name?: string; last_contacted?: string; created_at: string; source: string
}
type Pagination = { page: number; limit: number; total: number; pages: number }

const STAGES = ['all', 'new', 'contacted', 'replied', 'interested', 'demo_booked', 'closed_won', 'closed_lost', 'dnc']

const STAGE_BADGE: Record<string, string> = {
  new: 'bg-[#333] text-[#aaa]', contacted: 'bg-blue-900/40 text-blue-400',
  replied: 'bg-indigo-900/40 text-indigo-400', interested: 'bg-violet-900/40 text-violet-400',
  demo_booked: 'bg-orange-900/40 text-orange-400', closed_won: 'bg-green-900/40 text-green-400',
  closed_lost: 'bg-red-900/40 text-red-400', dnc: 'bg-[#222] text-[#555]',
}

export function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [stageFilter, setStageFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<string | null>(null)

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' })
      if (stageFilter !== 'all') params.set('stage', stageFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/crm/leads?${params}`)
      const data = await res.json()
      if (data.success) { setLeads(data.leads); setPagination(data.pagination) }
    } catch {}
    setLoading(false)
  }, [page, stageFilter, search])

  useEffect(() => { fetchLeads() }, [fetchLeads])

  async function syncLeads() {
    setSyncing(true); setSyncResult(null)
    try {
      const res = await fetch('/api/crm/sync', { method: 'POST' })
      const data = await res.json()
      if (data.success) { setSyncResult(`Synced: ${data.enrolled ?? 0} new, ${data.skipped ?? 0} existing`); fetchLeads() }
      else setSyncResult(`Error: ${data.error}`)
    } catch (e: any) { setSyncResult(`Error: ${e.message}`) }
    setSyncing(false)
  }

  async function updateStage(leadId: string, stage: string) {
    setUpdatingId(leadId)
    try {
      await fetch(`/api/crm/leads/${leadId}/stage`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage }),
      })
      fetchLeads()
    } catch {}
    setUpdatingId(null)
  }

  function handleSearch(e: React.FormEvent) { e.preventDefault(); setSearch(searchInput); setPage(1) }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={syncLeads} disabled={syncing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm ob-gradient-bg text-white rounded-lg hover:opacity-90 disabled:opacity-50">
            {syncing ? 'Syncing...' : 'Sync from Zeus'}
          </button>
          {syncResult && <span className="text-xs text-[#888]">{syncResult}</span>}
        </div>
        <a href="/api/crm/export" className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-[#2a2a2a] text-[#e5e5e5] rounded-lg hover:bg-[#1a1a1a]" download>
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex gap-1 flex-wrap">
          {STAGES.map(s => (
            <button key={s} onClick={() => { setStageFilter(s); setPage(1) }}
              className={`px-3 py-1 text-xs rounded-full border capitalize ${
                stageFilter === s ? 'ob-gradient-bg text-white border-transparent' : 'text-[#888] border-[#2a2a2a] hover:border-[#555]'
              }`}>
              {s === 'all' ? 'All' : s.replace('_', ' ')}
            </button>
          ))}
        </div>
        <form onSubmit={handleSearch} className="flex gap-2 ml-auto">
          <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone..."
            className="border border-[#1e1e1e] bg-[#111] rounded-lg px-3 py-1.5 text-sm text-[#e5e5e5] placeholder:text-[#555] w-56 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          <button type="submit" className="px-3 py-1.5 bg-[#1a1a1a] text-[#e5e5e5] text-sm rounded-lg hover:bg-[#222]">Search</button>
          {search && <button type="button" onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}
            className="px-3 py-1.5 text-[#888] text-sm hover:text-[#e5e5e5]">Clear</button>}
        </form>
      </div>

      <div className="text-sm text-[#888]">{pagination.total} lead{pagination.total !== 1 ? 's' : ''} — page {pagination.page} of {pagination.pages || 1}</div>

      <div className="ob-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-[#1e1e1e]">
              <tr className="text-xs text-[#888] uppercase tracking-wide">
                <th className="text-left px-4 py-3">Name</th>
                <th className="text-left px-4 py-3">Contact</th>
                <th className="text-left px-4 py-3">Company</th>
                <th className="text-left px-4 py-3">Industry</th>
                <th className="text-left px-4 py-3">Campaign</th>
                <th className="text-left px-4 py-3">Stage</th>
                <th className="text-left px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1e1e]">
              {loading ? (
                <tr><td colSpan={7} className="py-12 text-center text-sm text-[#555]">Loading...</td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-sm text-[#555]">No leads found</td></tr>
              ) : leads.map(lead => (
                <tr key={lead.id} className="hover:bg-[#1a1a1a]">
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-[#e5e5e5]">{lead.firstName} {lead.lastName || ''}</div>
                    {lead.title && <div className="text-xs text-[#555]">{lead.title}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {lead.email && <div className="text-xs text-[#888] truncate max-w-[180px]">{lead.email}</div>}
                    {lead.phone && <div className="text-xs text-[#666]">{lead.phone}</div>}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#e5e5e5]">{lead.company || '\u2014'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-[#1a1a1a] text-[#888] text-xs rounded capitalize">{lead.industry || '\u2014'}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#888] max-w-[140px] truncate" title={lead.campaign_name}>{lead.campaign_name || '\u2014'}</td>
                  <td className="px-4 py-3">
                    <select value={lead.stage} disabled={updatingId === lead.id}
                      onChange={e => updateStage(lead.id, e.target.value)}
                      className={`text-xs px-2 py-1 rounded border-0 cursor-pointer ${STAGE_BADGE[lead.stage] || 'bg-[#222]'} focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50`}>
                      {STAGES.filter(s => s !== 'all').map(s => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#555]">{new Date(lead.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pagination.pages > 1 && (
        <div className="flex gap-2 items-center justify-center">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-3 py-1.5 text-sm border border-[#2a2a2a] rounded-lg hover:bg-[#1a1a1a] disabled:opacity-40 text-[#e5e5e5]">Previous</button>
          <span className="text-sm text-[#888]">{page} / {pagination.pages}</span>
          <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page >= pagination.pages}
            className="px-3 py-1.5 text-sm border border-[#2a2a2a] rounded-lg hover:bg-[#1a1a1a] disabled:opacity-40 text-[#e5e5e5]">Next</button>
        </div>
      )}
    </div>
  )
}
