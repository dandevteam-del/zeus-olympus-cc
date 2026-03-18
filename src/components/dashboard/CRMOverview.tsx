'use client'

import { useState, useEffect } from 'react'

type Stats = {
  total_leads: number
  by_stage: Record<string, number>
  by_industry: Record<string, number>
  by_campaign: { id: string; name: string; count: number }[]
  last_sync?: string
}

type FunnelEntry = { stage: string; count: number; pct: number; conversion_from_prev: number | null }

const STAGE_COLORS: Record<string, string> = {
  new: 'bg-[#333]', contacted: 'bg-blue-500', replied: 'bg-indigo-500',
  interested: 'bg-violet-500', demo_booked: 'bg-orange-500',
  closed_won: 'bg-green-500', closed_lost: 'bg-red-500', dnc: 'bg-[#444]',
}

export function CRMOverview() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [funnel, setFunnel] = useState<FunnelEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, pipelineRes] = await Promise.all([
          fetch('/api/crm/stats'), fetch('/api/crm/pipeline'),
        ])
        const statsData = await statsRes.json()
        const pipelineData = await pipelineRes.json()
        if (statsData.success) setStats(statsData)
        if (pipelineData.success) setFunnel(pipelineData.funnel || [])
      } catch {}
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="flex items-center justify-center py-16 text-[#555] text-sm">Loading CRM data...</div>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Leads', value: stats?.total_leads || 0, color: 'text-[#e5e5e5]' },
          { label: 'Active Campaigns', value: stats?.by_campaign?.length || 0, color: 'text-blue-400' },
          { label: 'Demos Booked', value: stats?.by_stage?.demo_booked || 0, color: 'text-orange-400' },
          { label: 'Closed Won', value: stats?.by_stage?.closed_won || 0, color: 'text-green-400' },
        ].map(card => (
          <div key={card.label} className="ob-glass rounded-xl p-4">
            <div className="text-xs text-[#888] uppercase tracking-wide">{card.label}</div>
            <div className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="ob-glass rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#888] mb-4">Pipeline Funnel</h2>
          <div className="space-y-2">
            {funnel.filter(f => f.stage !== 'closed_lost' && f.stage !== 'dnc').map(f => (
              <div key={f.stage} className="flex items-center gap-3">
                <div className="w-28 text-xs text-[#888] capitalize">{f.stage.replace('_', ' ')}</div>
                <div className="flex-1 bg-[#1a1a1a] rounded-full h-5 overflow-hidden">
                  <div className={`h-full rounded-full ${STAGE_COLORS[f.stage] || 'bg-[#444]'} transition-all`}
                    style={{ width: `${Math.max(f.pct, f.count > 0 ? 2 : 0)}%` }} />
                </div>
                <div className="w-12 text-xs text-right text-[#e5e5e5] font-medium">{f.count}</div>
                <div className="w-10 text-xs text-right text-[#555]">{f.pct}%</div>
              </div>
            ))}
          </div>
          {stats?.last_sync && (
            <p className="text-xs text-[#555] mt-4">Last synced: {new Date(stats.last_sync).toLocaleString()}</p>
          )}
        </div>

        <div className="ob-glass rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#888] mb-4">By Industry</h2>
          <table className="w-full">
            <thead><tr className="text-xs text-[#555]">
              <th className="text-left pb-2">Industry</th>
              <th className="text-right pb-2">Leads</th>
              <th className="text-right pb-2">Share</th>
            </tr></thead>
            <tbody>
              {Object.entries(stats?.by_industry || {}).sort(([, a], [, b]) => b - a).map(([industry, count]) => (
                <tr key={industry} className="border-t border-[#1e1e1e]">
                  <td className="py-1.5 text-sm capitalize text-[#e5e5e5]">{industry}</td>
                  <td className="py-1.5 text-sm text-right font-medium text-[#e5e5e5]">{count}</td>
                  <td className="py-1.5 text-sm text-right text-[#555]">
                    {stats?.total_leads ? Math.round((count / stats.total_leads) * 100) : 0}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {stats?.by_campaign && stats.by_campaign.length > 0 && (
        <div className="ob-glass rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#888] mb-4">Campaign Enrollment</h2>
          <div className="space-y-2">
            {stats.by_campaign.map(c => (
              <div key={c.id} className="flex items-center justify-between py-1.5 border-t border-[#1e1e1e]">
                <span className="text-sm text-[#e5e5e5] truncate max-w-xs" title={c.name}>{c.name}</span>
                <span className="text-sm font-medium text-[#e5e5e5] bg-[#1a1a1a] px-2 py-0.5 rounded">{c.count} leads</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
