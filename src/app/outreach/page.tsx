'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '../../components/ui'
import { AccountabilityScoreboard } from '@/components/dashboard/AccountabilityScoreboard'

interface Campaign {
  id: string
  name: string
  status: string
  sent: number
  opens: number
  replies: number
  date: string
}

interface OutreachData {
  stats: { activeCampaigns: number; emailsSent: number; openRate: number; replyRate: number }
  campaigns: Campaign[]
  channels: { email: number; sms: number; voice: number; social: number }
}

const FALLBACK: OutreachData = {
  stats: { activeCampaigns: 0, emailsSent: 0, openRate: 0, replyRate: 0 },
  campaigns: [],
  channels: { email: 0, sms: 0, voice: 0, social: 0 },
}

export default function OutreachPage() {
  const [data, setData] = useState<OutreachData>(FALLBACK)

  useEffect(() => {
    Promise.allSettled([
      fetch('/api/outreach/campaigns').then(r => r.json()),
      fetch('/api/marketing/stats').then(r => r.json()),
    ]).then(([campaigns, stats]) => {
      const c = campaigns.status === 'fulfilled' ? campaigns.value : {}
      const s = stats.status === 'fulfilled' ? stats.value : {}
      setData({
        stats: { ...FALLBACK.stats, ...s.stats, ...c.stats },
        campaigns: c.campaigns || [],
        channels: { ...FALLBACK.channels, ...s.channels, ...c.channels },
      })
    })
  }, [])

  const statusTone = (s: string) => {
    const sl = s.toLowerCase()
    if (sl === 'active' || sl === 'running') return 'green' as const
    if (sl === 'paused') return 'yellow' as const
    if (sl === 'draft') return 'gray' as const
    return 'gray' as const
  }

  const stats = [
    { label: 'Active Campaigns', value: data.stats.activeCampaigns },
    { label: 'Emails Sent', value: data.stats.emailsSent.toLocaleString() },
    { label: 'Open Rate', value: `${data.stats.openRate}%` },
    { label: 'Reply Rate', value: `${data.stats.replyRate}%` },
  ]

  const channelList = [
    { name: 'Email', count: data.channels.email, icon: '\u2709' },
    { name: 'SMS', count: data.channels.sms, icon: '\uD83D\uDCF1' },
    { name: 'Voice', count: data.channels.voice, icon: '\uD83D\uDCDE' },
    { name: 'Social', count: data.channels.social, icon: '\uD83C\uDF10' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Outreach &amp; Marketing</h1>
        <p className="text-sm text-[#888]">Campaign management, outreach paths, and close accountability.</p>
      </div>

      <AccountabilityScoreboard compact />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(s => (
          <div key={s.label} className="ob-glass rounded-xl p-5 text-center">
            <div className="text-2xl font-bold text-[#e5e5e5]">{s.value}</div>
            <div className="text-[10px] text-[#888] uppercase tracking-wider mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Campaigns Table */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Campaigns</h2>
        <div className="ob-glass rounded-xl p-5 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#888]">
              <tr>
                <th className="p-2 text-xs">Name</th>
                <th className="p-2 text-xs">Status</th>
                <th className="p-2 text-xs">Sent</th>
                <th className="p-2 text-xs">Opens</th>
                <th className="p-2 text-xs">Replies</th>
                <th className="p-2 text-xs">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.campaigns.length === 0 ? (
                <tr><td className="p-4 text-[#555]" colSpan={6}>No campaigns yet.</td></tr>
              ) : (
                data.campaigns.map(c => (
                  <tr key={c.id} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-[#e5e5e5]">{c.name}</td>
                    <td className="p-2"><Badge tone={statusTone(c.status)}>{c.status.toUpperCase()}</Badge></td>
                    <td className="p-2 text-[#e5e5e5] font-mono">{c.sent.toLocaleString()}</td>
                    <td className="p-2 text-[#e5e5e5] font-mono">{c.opens.toLocaleString()}</td>
                    <td className="p-2 text-[#e5e5e5] font-mono">{c.replies.toLocaleString()}</td>
                    <td className="p-2 text-xs text-[#888]">{new Date(c.date).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Actions + Channel Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Quick Actions</h2>
          <div className="ob-glass rounded-xl p-5 flex gap-3 flex-wrap">
            <Button variant="primary">New Campaign</Button>
            <Button variant="secondary">View Templates</Button>
            <Button variant="secondary">Import Contacts</Button>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Channel Breakdown</h2>
          <div className="ob-glass rounded-xl p-5 grid grid-cols-2 gap-4">
            {channelList.map(ch => (
              <div key={ch.name} className="flex items-center gap-3">
                <span className="text-lg">{ch.icon}</span>
                <div>
                  <div className="text-sm font-bold text-[#e5e5e5]">{ch.count.toLocaleString()}</div>
                  <div className="text-[10px] text-[#888] uppercase">{ch.name}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
