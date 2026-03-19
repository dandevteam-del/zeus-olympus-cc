'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

type KPIs = {
  linkedin_connections_weekly?: number; email_daily?: number; emails_daily?: number
  calls_booked_weekly?: number; deals_monthly?: number; revenue_monthly?: number; sms_daily?: number
}

type Campaign = {
  id: string; name: string; enrolled: number; contacted: number; replied: number
  interested: number; demo_booked: number; closed_won: number; closed_lost: number; dnc: number
  description?: string; type?: string; category?: string; status?: string
  offer_price_min?: number; offer_price_max?: number; monthly_target?: number
  kpis?: KPIs; channels?: string[]; lead_sources?: string[]; target_audience?: string
  email_steps_count?: number; created_at?: string
}

const TYPE_COLORS: Record<string, string> = {
  monetization: 'bg-purple-900/40 text-purple-400 border-purple-500/30',
  'lead-gen': 'bg-blue-900/40 text-blue-400 border-blue-500/30',
  leadgen: 'bg-blue-900/40 text-blue-400 border-blue-500/30',
  drip: 'bg-green-900/40 text-green-400 border-green-500/30',
  omnichannel: 'bg-orange-900/40 text-orange-400 border-orange-500/30',
}

const CHANNEL_COLORS: Record<string, string> = {
  cold_email: 'bg-blue-900/30 text-blue-400', linkedin: 'bg-indigo-900/30 text-indigo-400',
  apollo: 'bg-violet-900/30 text-violet-400', referral: 'bg-emerald-900/30 text-emerald-400',
  sms: 'bg-green-900/30 text-green-400', ringless_voicemail: 'bg-amber-900/30 text-amber-400',
  google_ads_local: 'bg-red-900/30 text-red-400',
}

const TYPE_LABELS: Record<string, string> = {
  all: 'All', monetization: 'Revenue', omnichannel: 'Omnichannel', drip: 'Drip', 'lead-gen': 'Lead Gen',
}

const ALL_CHANNELS = ['cold_email', 'sms', 'linkedin', 'apollo', 'referral', 'ringless_voicemail', 'google_ads_local']

function fmtMoney(n: number) { return n >= 1000 ? `$${(n / 1000).toFixed(0)}K` : `$${n}` }

type NewCampaignForm = {
  name: string
  type: string
  target_audience: string
  channels: string[]
}

function NewCampaignModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState<NewCampaignForm>({ name: '', type: 'monetization', target_audience: '', channels: [] })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function toggleChannel(ch: string) {
    setForm(f => ({
      ...f,
      channels: f.channels.includes(ch) ? f.channels.filter(c => c !== ch) : [...f.channels, ch],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Campaign name is required'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/crm/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, status: 'active' }),
      })
      const data = await res.json()
      if (data.success) {
        onSuccess()
        onClose()
      } else {
        setError(data.error || 'Failed to create campaign')
      }
    } catch (e: any) {
      setError(e.message || 'Network error')
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="ob-glass rounded-2xl p-6 w-full max-w-md mx-4 border border-[#2a2a2a]">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-[#e5e5e5]">New Campaign</h2>
          <button onClick={onClose} className="text-[#555] hover:text-[#888] transition-colors text-lg leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#888] mb-1">Campaign Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. SaaS Direct Sales Q2"
              className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-[#444] transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-[#888] mb-1">Type</label>
            <select
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-[#e5e5e5] focus:outline-none focus:border-[#444] transition-colors"
            >
              <option value="monetization">Monetization</option>
              <option value="lead-gen">Lead Gen</option>
              <option value="drip">Drip</option>
              <option value="omnichannel">Omnichannel</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#888] mb-1">Target Audience</label>
            <input
              type="text"
              value={form.target_audience}
              onChange={e => setForm(f => ({ ...f, target_audience: e.target.value }))}
              placeholder="e.g. SaaS companies 10-200 employees"
              className="w-full bg-[#111] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-[#444] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs text-[#888] mb-2">Channels</label>
            <div className="flex flex-wrap gap-2">
              {ALL_CHANNELS.map(ch => {
                const selected = form.channels.includes(ch)
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer border transition-all ${
                      selected
                        ? 'ob-gradient-bg text-white border-transparent'
                        : 'border-[#2a2a2a] text-[#888] hover:border-[#555]'
                    }`}
                  >
                    {ch.replace(/_/g, ' ')}
                  </button>
                )
              })}
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Creating...' : 'Create Campaign'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#2a2a2a] text-[#888] text-xs font-medium rounded-lg hover:border-[#444] transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')
  const [showNewCampaignModal, setShowNewCampaignModal] = useState(false)

  const loadCampaigns = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/crm/campaigns')
      const data = await res.json()
      if (data.success) setCampaigns(data.campaigns || [])
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { loadCampaigns() }, [loadCampaigns])

  async function syncAll() {
    setSyncing(true)
    try { await fetch('/api/crm/sync', { method: 'POST' }); await loadCampaigns() } catch {}
    setSyncing(false)
  }

  const allTypes = ['all', ...Array.from(new Set(campaigns.map(c => c.type || 'unknown').filter(t => t !== 'unknown')))]
  const filtered = activeFilter === 'all' ? campaigns : campaigns.filter(c => c.type === activeFilter)
  const monetizationCampaigns = campaigns.filter(c => c.type === 'monetization')
  const otherCampaigns = campaigns.filter(c => c.type !== 'monetization')
  const totalRevenueTarget = campaigns.reduce((sum, c) => sum + (c.monthly_target || 0), 0)
  const totalEnrolled = campaigns.reduce((sum, c) => sum + (c.enrolled || 0), 0)
  const totalContacted = campaigns.reduce((sum, c) => sum + (c.contacted || 0), 0)

  if (loading) return <div className="flex items-center justify-center py-16 text-[#555] text-sm">Loading campaigns...</div>

  return (
    <div className="space-y-6">
      {showNewCampaignModal && (
        <NewCampaignModal
          onClose={() => setShowNewCampaignModal(false)}
          onSuccess={() => loadCampaigns()}
        />
      )}

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Campaigns', value: campaigns.length, color: 'text-[#e5e5e5]' },
          { label: 'Monthly Rev Target', value: totalRevenueTarget > 0 ? fmtMoney(totalRevenueTarget) : '\u2014', color: 'text-green-400' },
          { label: 'Total Enrolled', value: totalEnrolled.toLocaleString(), color: 'text-blue-400' },
          { label: 'Total Contacted', value: totalContacted.toLocaleString(), color: 'text-indigo-400' },
        ].map(stat => (
          <div key={stat.label} className="ob-glass rounded-xl p-4">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-[#888] mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1 bg-[#111] rounded-lg p-1 border border-[#1e1e1e]">
          {allTypes.map(t => (
            <button key={t} onClick={() => setActiveFilter(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeFilter === t ? 'ob-gradient-bg text-white' : 'text-[#888] hover:text-[#e5e5e5]'
              }`}>
              {TYPE_LABELS[t] || t}
              <span className="ml-1 text-[#555]">({t === 'all' ? campaigns.length : campaigns.filter(c => c.type === t).length})</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowNewCampaignModal(true)}
            className="px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 transition-colors">
            + New Campaign
          </button>
          <button onClick={syncAll} disabled={syncing}
            className="px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors">
            {syncing ? 'Syncing...' : 'Sync All Leads'}
          </button>
        </div>
      </div>

      {activeFilter === 'all' && monetizationCampaigns.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#e5e5e5]">Revenue Frameworks</h2>
            <span className="text-xs text-[#555]">Monetization campaigns with pricing + targets</span>
          </div>
          <div className="space-y-3">{monetizationCampaigns.map(c => <CampaignCard key={c.id} campaign={c} />)}</div>
        </div>
      )}

      {activeFilter === 'all' && otherCampaigns.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#e5e5e5]">Lead Gen Campaigns</h2>
            <span className="text-xs text-[#555]">Outreach and drip sequences</span>
          </div>
          <div className="space-y-3">{otherCampaigns.map(c => <CampaignCard key={c.id} campaign={c} />)}</div>
        </div>
      )}

      {activeFilter !== 'all' && (
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="ob-glass rounded-xl p-8 text-center text-[#555] text-sm">No campaigns of this type.</div>
          ) : filtered.map(c => <CampaignCard key={c.id} campaign={c} />)}
        </div>
      )}
    </div>
  )
}

function CampaignCard({ campaign: c }: { campaign: Campaign }) {
  const [syncing, setSyncing] = useState(false)
  async function launchSync() { setSyncing(true); try { await fetch('/api/crm/sync', { method: 'POST' }) } catch {} setSyncing(false) }

  const contactedPct = c.enrolled > 0 ? Math.round((c.contacted / c.enrolled) * 100) : 0
  const revenueProgress = c.monthly_target && c.closed_won > 0
    ? Math.min(100, Math.round(((c.closed_won * ((c.offer_price_min || 0) + (c.offer_price_max || 0)) / 2) / c.monthly_target) * 100)) : 0
  const typeColorClass = TYPE_COLORS[c.type || 'omnichannel'] || 'bg-[#222] text-[#888] border-[#333]'
  const emailsPerDay = c.kpis?.email_daily || c.kpis?.emails_daily
  const avgDeal = c.offer_price_min && c.offer_price_max ? Math.round((c.offer_price_min + c.offer_price_max) / 2) : null

  return (
    <div className="ob-glass rounded-xl p-5 hover:border-[#333] transition-colors">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-sm">
              <Link href={`/crm/campaigns/${c.id}`}
                className="text-[#e5e5e5] hover:text-blue-400 transition-colors">
                {c.name}
              </Link>
            </h3>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${typeColorClass}`}>{c.type || 'unknown'}</span>
            {c.status === 'active' && (
              <span className="flex items-center gap-1 text-xs text-green-400">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span>active
              </span>
            )}
          </div>
          {c.description && <p className="text-xs text-[#888] mt-1 leading-relaxed line-clamp-2">{c.description}</p>}
          {c.target_audience && <p className="text-xs text-[#555] mt-0.5 italic line-clamp-1">Target: {c.target_audience}</p>}
        </div>
        {(c.offer_price_min || c.monthly_target) && (
          <div className="shrink-0 text-right">
            {c.offer_price_min && c.offer_price_max && <div className="text-sm font-bold text-purple-400">{fmtMoney(c.offer_price_min)} – {fmtMoney(c.offer_price_max)}</div>}
            {c.monthly_target && <div className="text-xs text-[#888]">target: {fmtMoney(c.monthly_target)}/mo</div>}
            {avgDeal && <div className="text-xs text-[#555]">avg deal: {fmtMoney(avgDeal)}</div>}
          </div>
        )}
      </div>

      {c.monthly_target && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#888]">Monthly Revenue Progress</span>
            <span className="font-medium text-[#e5e5e5]">{revenueProgress}% of {fmtMoney(c.monthly_target)}</span>
          </div>
          <div className="h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
            <div className="h-full ob-gradient-bg rounded-full transition-all" style={{ width: `${revenueProgress}%` }} />
          </div>
        </div>
      )}

      {c.kpis && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-4">
          {emailsPerDay && <div className="bg-blue-900/20 rounded-lg p-2 text-center"><div className="text-sm font-bold text-blue-400">{emailsPerDay}</div><div className="text-xs text-blue-500/70">emails/day</div></div>}
          {c.kpis.sms_daily && <div className="bg-green-900/20 rounded-lg p-2 text-center"><div className="text-sm font-bold text-green-400">{c.kpis.sms_daily}</div><div className="text-xs text-green-500/70">SMS/day</div></div>}
          {c.kpis.linkedin_connections_weekly && <div className="bg-indigo-900/20 rounded-lg p-2 text-center"><div className="text-sm font-bold text-indigo-400">{c.kpis.linkedin_connections_weekly}</div><div className="text-xs text-indigo-500/70">LI/week</div></div>}
          {c.kpis.calls_booked_weekly && <div className="bg-orange-900/20 rounded-lg p-2 text-center"><div className="text-sm font-bold text-orange-400">{c.kpis.calls_booked_weekly}</div><div className="text-xs text-orange-500/70">calls/week</div></div>}
          {c.kpis.deals_monthly && <div className="bg-emerald-900/20 rounded-lg p-2 text-center"><div className="text-sm font-bold text-emerald-400">{c.kpis.deals_monthly}</div><div className="text-xs text-emerald-500/70">deals/mo</div></div>}
        </div>
      )}

      <div className="grid grid-cols-8 gap-1 mb-4">
        {[
          { label: 'New', val: Math.max(0, c.enrolled - c.contacted), color: 'bg-[#333]' },
          { label: 'Contacted', val: c.contacted, color: 'bg-blue-500/40' },
          { label: 'Replied', val: c.replied, color: 'bg-indigo-500/40' },
          { label: 'Interested', val: c.interested, color: 'bg-violet-500/40' },
          { label: 'Demo', val: c.demo_booked, color: 'bg-orange-500/40' },
          { label: 'Won', val: c.closed_won, color: 'bg-green-500/40' },
          { label: 'Lost', val: c.closed_lost, color: 'bg-red-500/40' },
          { label: 'DNC', val: c.dnc, color: 'bg-[#222]' },
        ].map(item => (
          <div key={item.label} className="text-center">
            <div className={`rounded py-1 text-xs font-medium ${item.color} ${item.val > 0 ? 'opacity-100' : 'opacity-30'}`}>{item.val}</div>
            <div className="text-xs text-[#555] mt-0.5">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {c.channels && c.channels.map(ch => (
            <span key={ch} className={`px-2 py-0.5 rounded text-xs font-medium ${CHANNEL_COLORS[ch] || 'bg-[#222] text-[#888]'}`}>{ch.replace(/_/g, ' ')}</span>
          ))}
          {c.email_steps_count != null && c.email_steps_count > 0 && <span className="px-2 py-0.5 rounded text-xs bg-[#1a1a1a] text-[#888]">{c.email_steps_count}-step sequence</span>}
          {c.enrolled > 0 && <span className="text-xs text-[#555]">{contactedPct}% contacted</span>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={launchSync} disabled={syncing}
            className="px-3 py-1.5 text-xs font-medium ob-gradient-bg text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-colors">
            {syncing ? 'Launching...' : 'Launch'}
          </button>
        </div>
      </div>
    </div>
  )
}
