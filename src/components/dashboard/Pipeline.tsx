'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

type Lead = { id: string; firstName: string; lastName?: string; email?: string; industry?: string; company?: string; stage: string; campaign_name?: string }
type FunnelEntry = { stage: string; count: number; pct: number; conversion_from_prev: number | null }

const STAGES = ['new', 'contacted', 'replied', 'interested', 'demo_booked', 'closed_won', 'closed_lost', 'dnc']

const STAGE_HEADER_COLORS: Record<string, string> = {
  new: 'bg-[#333] text-[#aaa]', contacted: 'bg-blue-900/40 text-blue-400',
  replied: 'bg-indigo-900/40 text-indigo-400', interested: 'bg-violet-900/40 text-violet-400',
  demo_booked: 'bg-orange-900/40 text-orange-400', closed_won: 'bg-green-900/40 text-green-400',
  closed_lost: 'bg-red-900/40 text-red-400', dnc: 'bg-[#222] text-[#555]',
}

const NEXT_STAGE: Record<string, string> = {
  new: 'contacted', contacted: 'replied', replied: 'interested',
  interested: 'demo_booked', demo_booked: 'closed_won',
  closed_won: 'closed_won', closed_lost: 'closed_lost', dnc: 'dnc',
}

export function Pipeline() {
  const [leadsByStage, setLeadsByStage] = useState<Record<string, Lead[]>>({})
  const [funnel, setFunnel] = useState<FunnelEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [totalLeads, setTotalLeads] = useState(0)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [dragLeadId, setDragLeadId] = useState<string | null>(null)
  const [dragOverStage, setDragOverStage] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [pipelineRes, ...stageResults] = await Promise.all([
        fetch('/api/crm/pipeline'),
        ...STAGES.map(s => fetch(`/api/crm/leads?stage=${s}&limit=200`)),
      ])
      const pipelineData = await pipelineRes.json()
      if (pipelineData.success) { setFunnel(pipelineData.funnel || []); setTotalLeads(pipelineData.total_leads || 0) }
      const byStage: Record<string, Lead[]> = {}
      for (let i = 0; i < STAGES.length; i++) {
        const d = await stageResults[i].json()
        byStage[STAGES[i]] = d.leads || []
      }
      setLeadsByStage(byStage)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  async function moveToNextStage(lead: Lead) {
    const next = NEXT_STAGE[lead.stage]
    if (!next || next === lead.stage) return
    setUpdatingId(lead.id)
    try {
      await fetch(`/api/crm/leads/${lead.id}/stage`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: next }),
      })
      loadData()
    } catch {}
    setUpdatingId(null)
  }

  function handleDragStart(e: React.DragEvent, leadId: string) {
    setDragLeadId(leadId)
    e.dataTransfer.effectAllowed = 'move'
  }

  async function handleDrop(e: React.DragEvent, targetStage: string) {
    e.preventDefault()
    setDragOverStage(null)
    if (!dragLeadId) return
    const leadId = dragLeadId
    const currentStage = Object.entries(leadsByStage).find(([, leads]) =>
      leads.some(l => l.id === leadId)
    )?.[0]
    if (!currentStage || currentStage === targetStage) { setDragLeadId(null); return }
    setUpdatingId(leadId)
    setDragLeadId(null)
    try {
      await fetch(`/api/crm/leads/${leadId}/stage`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: targetStage }),
      })
      loadData()
    } catch {}
    setUpdatingId(null)
  }

  if (loading) return <div className="flex items-center justify-center py-16 text-[#555] text-sm">Loading pipeline...</div>

  return (
    <div className="space-y-6">
      <div className="ob-glass rounded-xl p-4">
        <div className="flex gap-1 items-end h-16">
          {funnel.filter(f => !['closed_lost', 'dnc'].includes(f.stage)).map(f => {
            const height = totalLeads > 0 ? Math.max((f.count / totalLeads) * 100, f.count > 0 ? 10 : 0) : 0
            return (
              <div key={f.stage} className="flex-1 flex flex-col items-center gap-1" title={`${f.stage}: ${f.count}`}>
                <span className="text-xs text-[#888] font-medium">{f.count}</span>
                <div className={`w-full rounded-t ${f.stage === 'new' ? 'bg-[#444]' : f.stage === 'contacted' ? 'bg-blue-500' : f.stage === 'replied' ? 'bg-indigo-500' : f.stage === 'interested' ? 'bg-violet-500' : f.stage === 'demo_booked' ? 'bg-orange-500' : 'bg-green-500'}`}
                  style={{ height: `${height}%`, minHeight: f.count > 0 ? '8px' : '2px', opacity: 0.8 }} />
                <span className="text-xs text-[#555] capitalize whitespace-nowrap">{f.stage.replace('_', ' ')}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 overflow-x-auto" style={{ minWidth: '700px' }}>
        {STAGES.map(stage => {
          const stageLeads = leadsByStage[stage] || []
          const isDropTarget = dragOverStage === stage
          return (
            <div key={stage} className="min-w-0"
              onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage) }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={(e) => handleDrop(e, stage)}
            >
              <div className={`px-3 py-2 rounded-t-lg text-xs font-semibold uppercase tracking-wide flex justify-between ${STAGE_HEADER_COLORS[stage]}`}>
                <span>{stage.replace('_', ' ')}</span><span>{stageLeads.length}</span>
              </div>
              <div className={`border border-t-0 border-[#1e1e1e] rounded-b-lg bg-[#0d0d0d] p-2 space-y-2 min-h-24 transition-all ${isDropTarget ? 'ring-2 ring-blue-500/50' : ''}`}>
                {stageLeads.slice(0, 15).map(lead => (
                  <div key={lead.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, lead.id)}
                    className={`ob-glass rounded-lg p-2.5 text-xs cursor-grab active:cursor-grabbing transition-opacity ${dragLeadId === lead.id ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <Link href={`/crm/leads/${lead.id}`} className="font-medium text-[#e5e5e5] hover:text-blue-400 transition-colors text-xs truncate block">
                      {lead.firstName} {lead.lastName || ''}
                    </Link>
                    {lead.company && <div className="text-[#666] text-xs truncate mt-0.5">{lead.company}</div>}
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {lead.industry && <span className="px-1.5 py-0.5 rounded text-xs bg-[#1a1a1a] text-[#888]">{lead.industry}</span>}
                      <span className={`px-1.5 py-0.5 rounded text-xs ${STAGE_HEADER_COLORS[lead.stage]}`}>{lead.stage.replace('_', ' ')}</span>
                    </div>
                    {!['closed_won', 'closed_lost', 'dnc'].includes(stage) && NEXT_STAGE[stage] !== stage && (
                      <button onClick={() => moveToNextStage(lead)} disabled={updatingId === lead.id}
                        className="mt-2 w-full text-xs py-1 bg-[#1a1a1a] hover:bg-[#222] rounded text-[#888] disabled:opacity-40">
                        {updatingId === lead.id ? '...' : 'Move to ' + NEXT_STAGE[stage].replace('_', ' ')}
                      </button>
                    )}
                  </div>
                ))}
                {stageLeads.length > 15 && <div className="text-center text-xs text-[#555] py-1">+{stageLeads.length - 15} more</div>}
                {stageLeads.length === 0 && <div className="text-center text-xs text-[#333] py-4">empty</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
