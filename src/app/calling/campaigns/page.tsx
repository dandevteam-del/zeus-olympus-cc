'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button, Badge, Input } from '@/components/ui'

type Campaign = {
  id: string
  name: string
  status: string
  lineCount: number
  totalLeads: number
  leadsDialed: number
  leadsAnswered: number
  leadsBooked: number
  profile: { name: string }
  createdAt: string
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/calling/campaigns').then(r => r.json()),
      fetch('/api/calling/profiles').then(r => r.json()),
    ])
      .then(([c, p]) => {
        setCampaigns(c.campaigns ?? [])
        setProfiles(p.profiles ?? [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const createCampaign = async () => {
    const name = prompt('Campaign name:')
    if (!name) return
    const profileId = profiles[0]?.id
    if (!profileId) { alert('Create a profile first'); return }
    const res = await fetch('/api/calling/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, profileId, lineCount: 3, maxLines: 5 }),
    })
    if (res.ok) {
      const d = await res.json()
      setCampaigns(prev => [d.campaign, ...prev])
    }
  }

  const startCampaign = async (id: string) => {
    const res = await fetch(`/api/calling/campaigns/${id}/start`, { method: 'POST' })
    const data = await res.json()
    if (data.started) {
      setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status: 'CAMPAIGN_ACTIVE' } : c))
    } else {
      alert(data.error)
    }
  }

  const stopCampaign = async (id: string) => {
    const res = await fetch(`/api/calling/campaigns/${id}/stop`, { method: 'POST' })
    const data = await res.json()
    if (data.stopped) {
      setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status: 'CAMPAIGN_PAUSED' } : c))
    } else {
      alert(data.error)
    }
  }

  const statusTone = (s: string): 'green' | 'yellow' | 'red' | 'blue' | 'gray' => {
    switch (s) {
      case 'CAMPAIGN_ACTIVE': return 'green'
      case 'CAMPAIGN_DRAFT': return 'yellow'
      case 'CAMPAIGN_PAUSED': return 'blue'
      case 'CAMPAIGN_COMPLETED': return 'gray'
      default: return 'gray'
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Campaigns</h2>
        <Button onClick={createCampaign}>+ New Campaign</Button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : campaigns.length === 0 ? (
        <p className="text-sm text-gray-400">No campaigns yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase">
              <th className="pb-2">Name</th>
              <th className="pb-2">Profile</th>
              <th className="pb-2">Leads</th>
              <th className="pb-2">Dialed</th>
              <th className="pb-2">Booked</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map(c => (
              <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3">
                  <Link href={`/calling/campaigns/${c.id}`} className="text-blue-700 hover:underline font-medium">
                    {c.name}
                  </Link>
                </td>
                <td className="py-3 text-gray-500">{c.profile?.name ?? '-'}</td>
                <td className="py-3 text-gray-500">{c.totalLeads}</td>
                <td className="py-3 text-gray-500">{c.leadsDialed}</td>
                <td className="py-3 font-medium text-green-700">{c.leadsBooked}</td>
                <td className="py-3">
                  <Badge tone={statusTone(c.status)}>
                    {c.status.replace('CAMPAIGN_', '')}
                  </Badge>
                </td>
                <td className="py-3">
                  <div className="flex gap-1">
                    {(c.status === 'CAMPAIGN_DRAFT' || c.status === 'CAMPAIGN_PAUSED') && (
                      <Button variant="secondary" onClick={() => startCampaign(c.id)}>Start</Button>
                    )}
                    {c.status === 'CAMPAIGN_ACTIVE' && (
                      <Button variant="secondary" onClick={() => stopCampaign(c.id)}>Stop</Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
