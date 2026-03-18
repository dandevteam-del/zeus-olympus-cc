'use client'

import { useState, useEffect, use } from 'react'
import { Button, Input, Badge } from '@/components/ui'

type Lead = {
  id: string
  phone: string
  name: string | null
  status: string
  priority: number
  attempts: number
  maxAttempts: number
  outcome: string | null
}

export default function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [campaign, setCampaign] = useState<any>(null)
  const [leads, setLeads] = useState<Lead[]>([])
  const [leadSummary, setLeadSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newPhone, setNewPhone] = useState('')
  const [newName, setNewName] = useState('')

  const load = () => {
    Promise.all([
      fetch(`/api/calling/campaigns/${id}`).then(r => r.json()),
      fetch(`/api/calling/campaigns/${id}/leads?limit=50`).then(r => r.json()),
    ])
      .then(([c, l]) => {
        setCampaign(c.campaign)
        setLeadSummary(c.leadSummary)
        setLeads(l.leads ?? [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  const addLead = async () => {
    if (!newPhone) return
    const res = await fetch(`/api/calling/campaigns/${id}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leads: [{ phone: newPhone, name: newName || undefined }] }),
    })
    if (res.ok) {
      setNewPhone('')
      setNewName('')
      load()
    }
  }

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const lines = text.split('\n').slice(1) // skip header
    const leadsToAdd = lines
      .map(line => {
        const [phone, name, email, company, priority] = line.split(',').map(s => s.trim())
        if (!phone) return null
        return { phone, name: name || undefined, email: email || undefined, company: company || undefined, priority: parseInt(priority) || 5 }
      })
      .filter(Boolean)

    if (leadsToAdd.length === 0) return

    const res = await fetch(`/api/calling/campaigns/${id}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leads: leadsToAdd }),
    })
    if (res.ok) load()
  }

  const statusTone = (s: string): 'green' | 'yellow' | 'red' | 'blue' | 'gray' => {
    switch (s) {
      case 'LEAD_COMPLETED': return 'green'
      case 'LEAD_DIALING': return 'blue'
      case 'LEAD_PENDING': return 'yellow'
      case 'LEAD_SKIPPED': return 'gray'
      case 'LEAD_DNC': return 'red'
      case 'LEAD_FAILED': return 'red'
      default: return 'gray'
    }
  }

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>
  if (!campaign) return <p className="text-sm text-red-600">Campaign not found</p>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{campaign.name}</h2>
          <p className="text-sm text-gray-500">
            {campaign.totalLeads} leads | {campaign.leadsDialed} dialed | {campaign.leadsBooked} booked
          </p>
        </div>
        <Badge tone={campaign.status === 'CAMPAIGN_ACTIVE' ? 'green' : 'yellow'}>
          {campaign.status.replace('CAMPAIGN_', '')}
        </Badge>
      </div>

      {/* Add leads */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Add Leads</h3>
        <div className="flex gap-2">
          <Input placeholder="+15551234567" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="w-44" />
          <Input placeholder="Name" value={newName} onChange={e => setNewName(e.target.value)} className="w-40" />
          <Button variant="secondary" onClick={addLead}>Add</Button>
          <label className="cursor-pointer">
            <Button variant="secondary" onClick={() => document.getElementById('csv-upload')?.click()}>
              Upload CSV
            </Button>
            <input id="csv-upload" type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} />
          </label>
        </div>
      </div>

      {/* Lead list */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-3">Leads ({leads.length})</h3>
        {leads.length === 0 ? (
          <p className="text-sm text-gray-400">No leads yet. Add leads manually or upload a CSV.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase">
                <th className="pb-2">Phone</th>
                <th className="pb-2">Name</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Attempts</th>
                <th className="pb-2">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {leads.map(l => (
                <tr key={l.id} className="border-b border-gray-100">
                  <td className="py-2 font-mono">{l.phone}</td>
                  <td className="py-2 text-gray-700">{l.name ?? '-'}</td>
                  <td className="py-2"><Badge tone={statusTone(l.status)}>{l.status.replace('LEAD_', '')}</Badge></td>
                  <td className="py-2 text-gray-500">{l.attempts}/{l.maxAttempts}</td>
                  <td className="py-2 text-gray-500">{l.outcome?.replace(/_/g, ' ') ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
