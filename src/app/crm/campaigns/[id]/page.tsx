'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

type KPIs = {
  linkedin_connections_weekly?: number
  email_daily?: number
  emails_daily?: number
  calls_booked_weekly?: number
  deals_monthly?: number
  revenue_monthly?: number
  sms_daily?: number
}

type Touchpoint = { day: number; action: string; channel: string; template?: string }

type Lead = {
  id: string
  firstName: string
  lastName?: string
  email?: string
  stage: string
  last_contacted?: string
}

type Campaign = {
  id: string
  name: string
  enrolled: number
  contacted: number
  replied: number
  interested: number
  demo_booked: number
  closed_won: number
  closed_lost: number
  dnc: number
  description?: string
  type?: string
  status?: string
  offer_price_min?: number
  offer_price_max?: number
  monthly_target?: number
  kpis?: KPIs
  channels?: string[]
  target_audience?: string
  created_at?: string
  touchpoints?: Touchpoint[]
  leads?: Lead[]
}

const CHANNEL_COLORS: Record<string, string> = {
  cold_email: 'bg-blue-900/30 text-blue-400',
  linkedin: 'bg-indigo-900/30 text-indigo-400',
  apollo: 'bg-violet-900/30 text-violet-400',
  referral: 'bg-emerald-900/30 text-emerald-400',
  sms: 'bg-green-900/30 text-green-400',
  ringless_voicemail: 'bg-amber-900/30 text-amber-400',
  google_ads_local: 'bg-red-900/30 text-red-400',
}

const STAGE_BADGE: Record<string, string> = {
  new: 'bg-[#333] text-[#aaa]',
  contacted: 'bg-blue-900/40 text-blue-400',
  replied: 'bg-indigo-900/40 text-indigo-400',
  interested: 'bg-violet-900/40 text-violet-400',
  demo_booked: 'bg-orange-900/40 text-orange-400',
  closed_won: 'bg-green-900/40 text-green-400',
  closed_lost: 'bg-red-900/40 text-red-400',
  dnc: 'bg-[#222] text-[#555]',
}

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-900/30 text-green-400',
  paused: 'bg-yellow-900/30 text-yellow-400',
  draft: 'bg-[#333] text-[#888]',
  completed: 'bg-blue-900/30 text-blue-400',
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="ob-glass rounded-xl p-4 text-center">
      <p className="text-2xl font-bold text-[#e5e5e5]">{value.toLocaleString()}</p>
      <p className="text-xs text-[#555] uppercase tracking-wide mt-1">{label}</p>
    </div>
  )
}

function synthesizeTimeline(kpis: KPIs): Touchpoint[] {
  const timeline: Touchpoint[] = []
  const emailVol = kpis.email_daily || kpis.emails_daily
  if (emailVol) {
    timeline.push({ day: 1, action: `Email outreach — ${emailVol} emails/day`, channel: 'cold_email' })
    timeline.push({ day: 3, action: 'Follow-up email', channel: 'cold_email' })
  }
  if (kpis.linkedin_connections_weekly) {
    timeline.push({ day: 5, action: `LinkedIn connect — ${kpis.linkedin_connections_weekly} connects/week`, channel: 'linkedin' })
  }
  if (kpis.sms_daily) {
    timeline.push({ day: 7, action: `SMS follow-up — ${kpis.sms_daily}/day`, channel: 'sms' })
  }
  if (kpis.calls_booked_weekly) {
    timeline.push({ day: 10, action: `Phone call outreach — ${kpis.calls_booked_weekly} calls/week booked`, channel: 'cold_email' })
  }
  if (emailVol) {
    timeline.push({ day: 14, action: 'Final follow-up email', channel: 'cold_email' })
  }
  if (timeline.length === 0) {
    timeline.push({ day: 1, action: 'Initial outreach', channel: 'cold_email' })
  }
  return timeline
}

export default function CampaignDetailPage() {
  const params = useParams()
  const id = params?.id as string

  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    fetch(`/api/crm/campaigns/${id}`)
      .then(async res => {
        const data = await res.json()
        if (!res.ok || data.success === false) {
          setNotFound(true)
        } else {
          setCampaign(data.campaign || data)
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-[#555] text-sm">
        Loading campaign...
      </div>
    )
  }

  if (notFound || !campaign) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-[#888] text-sm">Campaign not found.</p>
        <Link href="/crm/campaigns" className="text-blue-400 text-sm hover:underline">
          ← Back to Campaigns
        </Link>
      </div>
    )
  }

  const touchpoints =
    campaign.touchpoints && campaign.touchpoints.length > 0
      ? campaign.touchpoints
      : campaign.kpis
        ? synthesizeTimeline(campaign.kpis)
        : [{ day: 1, action: 'Initial outreach', channel: 'cold_email' }]

  const funnelSteps = [
    { label: 'Enrolled', value: campaign.enrolled },
    { label: 'Contacted', value: campaign.contacted },
    { label: 'Replied', value: campaign.replied },
    { label: 'Interested', value: campaign.interested },
    { label: 'Demo Booked', value: campaign.demo_booked },
    { label: 'Won', value: campaign.closed_won },
  ]
  const maxFunnel = Math.max(...funnelSteps.map(s => s.value), 1)

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back link */}
      <Link
        href="/crm/campaigns"
        className="inline-flex items-center gap-1.5 text-sm text-[#888] hover:text-[#e5e5e5] transition-colors"
      >
        ← Back to Campaigns
      </Link>

      {/* Header */}
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold text-[#e5e5e5]">{campaign.name}</h1>
          {campaign.type && (
            <span className="px-2 py-0.5 text-xs rounded bg-[#1a1a1a] text-[#888] capitalize">
              {campaign.type.replace('_', ' ')}
            </span>
          )}
          {campaign.status && (
            <span
              className={`px-2 py-0.5 text-xs rounded capitalize ${STATUS_COLORS[campaign.status] || 'bg-[#222] text-[#888]'}`}
            >
              {campaign.status}
            </span>
          )}
        </div>
        {campaign.target_audience && (
          <p className="text-sm text-[#888] mt-1">Target: {campaign.target_audience}</p>
        )}
        {campaign.channels && campaign.channels.length > 0 && (
          <div className="flex gap-2 flex-wrap mt-2">
            {campaign.channels.map(ch => (
              <span
                key={ch}
                className={`px-2 py-0.5 text-xs rounded ${CHANNEL_COLORS[ch] || 'bg-[#222] text-[#888]'}`}
              >
                {ch.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}
        {(campaign.offer_price_min || campaign.monthly_target) && (
          <p className="text-xs text-[#555] mt-2">
            {campaign.offer_price_min && campaign.offer_price_max
              ? `$${campaign.offer_price_min.toLocaleString()} – $${campaign.offer_price_max.toLocaleString()} per deal`
              : ''}
            {campaign.offer_price_min && campaign.monthly_target ? ' · ' : ''}
            {campaign.monthly_target
              ? `$${campaign.monthly_target.toLocaleString()}/mo target`
              : ''}
          </p>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Enrolled" value={campaign.enrolled} />
        <StatCard label="Contacted" value={campaign.contacted} />
        <StatCard label="Replied" value={campaign.replied} />
        <StatCard label="Interested" value={campaign.interested} />
      </div>

      {/* Touchpoint Timeline */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Touchpoint Timeline</h2>
        <div className="relative space-y-4 pl-8">
          <div className="absolute left-[27px] top-0 bottom-0 w-px bg-[#1e1e1e]" />
          {touchpoints.map((tp, i) => (
            <div key={i} className="relative flex items-start gap-3">
              <span className="absolute left-[-27px] bg-[#1a1a1a] text-[#888] rounded px-2 py-0.5 text-xs min-w-[56px] text-center shrink-0 z-10">
                Day {tp.day}
              </span>
              <div className="ml-8">
                <p className="text-sm text-[#e5e5e5]">{tp.action}</p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 text-xs rounded ${CHANNEL_COLORS[tp.channel] || 'bg-[#222] text-[#888]'}`}
                >
                  {tp.channel.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Per-Lead Engagement */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Lead Engagement</h2>
        {campaign.leads && campaign.leads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#555] text-xs uppercase tracking-wide border-b border-[#1e1e1e]">
                  <th className="pb-2 pr-4">Name</th>
                  <th className="pb-2 pr-4">Email</th>
                  <th className="pb-2 pr-4">Stage</th>
                  <th className="pb-2">Last Contacted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e1e1e]">
                {campaign.leads.map(lead => (
                  <tr key={lead.id} className="hover:bg-white/[0.02]">
                    <td className="py-2 pr-4">
                      <Link
                        href={`/crm/leads/${lead.id}`}
                        className="text-blue-400 hover:underline"
                      >
                        {lead.firstName} {lead.lastName || ''}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-[#888]">{lead.email || '—'}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`px-2 py-0.5 text-xs rounded capitalize ${STAGE_BADGE[lead.stage] || 'bg-[#222] text-[#888]'}`}
                      >
                        {lead.stage.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-2 text-[#888]">
                      {lead.last_contacted
                        ? new Date(lead.last_contacted).toLocaleDateString()
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-2">
            {funnelSteps.map(step => {
              const pct = maxFunnel > 0 ? (step.value / maxFunnel) * 100 : 0
              return (
                <div key={step.label} className="flex items-center gap-3">
                  <span className="text-xs text-[#888] w-24 text-right shrink-0">{step.label}</span>
                  <div className="flex-1 bg-[#1a1a1a] rounded-full h-5 overflow-hidden">
                    <div
                      className="h-full bg-blue-500/30 rounded-full flex items-center justify-end pr-2 transition-all"
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    >
                      {step.value > 0 && (
                        <span className="text-xs text-blue-400 font-medium">{step.value}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
