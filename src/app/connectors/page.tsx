'use client'

import { useState, useMemo } from 'react'
import { Badge, Input } from '@/components/ui'

type ConnectorStatus = 'connected' | 'configured' | 'available'

interface Connector {
  name: string
  category: string
  status: ConnectorStatus
}

const CONNECTORS: Connector[] = [
  // CRM
  { name: 'HubSpot', category: 'CRM', status: 'connected' },
  { name: 'Salesforce', category: 'CRM', status: 'available' },
  { name: 'Pipedrive', category: 'CRM', status: 'available' },
  { name: 'Zoho', category: 'CRM', status: 'available' },
  { name: 'GHL', category: 'CRM', status: 'configured' },
  // Communication
  { name: 'Slack', category: 'Communication', status: 'connected' },
  { name: 'Discord', category: 'Communication', status: 'connected' },
  { name: 'Twilio', category: 'Communication', status: 'connected' },
  { name: 'SendGrid', category: 'Communication', status: 'configured' },
  { name: 'Telegram', category: 'Communication', status: 'connected' },
  // DevTools
  { name: 'GitHub', category: 'DevTools', status: 'connected' },
  { name: 'GitLab', category: 'DevTools', status: 'available' },
  { name: 'Jira', category: 'DevTools', status: 'available' },
  { name: 'Linear', category: 'DevTools', status: 'available' },
  { name: 'Vercel', category: 'DevTools', status: 'connected' },
  // Finance
  { name: 'Stripe', category: 'Finance', status: 'configured' },
  { name: 'QuickBooks', category: 'Finance', status: 'available' },
  { name: 'Plaid', category: 'Finance', status: 'available' },
  // Marketing
  { name: 'Mailchimp', category: 'Marketing', status: 'available' },
  { name: 'ActiveCampaign', category: 'Marketing', status: 'available' },
  { name: 'Klaviyo', category: 'Marketing', status: 'available' },
  // Productivity
  { name: 'Notion', category: 'Productivity', status: 'available' },
  { name: 'Airtable', category: 'Productivity', status: 'available' },
  { name: 'Google Workspace', category: 'Productivity', status: 'configured' },
  // Cloud
  { name: 'AWS', category: 'Cloud', status: 'connected' },
  { name: 'GCP', category: 'Cloud', status: 'available' },
  { name: 'Cloudflare', category: 'Cloud', status: 'connected' },
  // Analytics
  { name: 'Mixpanel', category: 'Analytics', status: 'available' },
  { name: 'GA4', category: 'Analytics', status: 'available' },
  // Ecommerce
  { name: 'Shopify', category: 'Ecommerce', status: 'available' },
  { name: 'WooCommerce', category: 'Ecommerce', status: 'available' },
  // Social
  { name: 'Meta', category: 'Social', status: 'available' },
  { name: 'LinkedIn', category: 'Social', status: 'available' },
  { name: 'Twitter/X', category: 'Social', status: 'available' },
]

const CATEGORIES = ['All', 'CRM', 'Communication', 'DevTools', 'Finance', 'Marketing', 'Productivity', 'Cloud', 'Analytics', 'Ecommerce', 'Social']

export default function ConnectorsPage() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    return CONNECTORS.filter(c => {
      const matchCategory = activeCategory === 'All' || c.category === activeCategory
      const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase())
      return matchCategory && matchSearch
    })
  }, [activeCategory, search])

  const stats = useMemo(() => ({
    total: CONNECTORS.length,
    connected: CONNECTORS.filter(c => c.status === 'connected').length,
    configured: CONNECTORS.filter(c => c.status === 'configured').length,
    available: CONNECTORS.filter(c => c.status === 'available').length,
  }), [])

  const statusDot = (status: ConnectorStatus) => {
    if (status === 'connected') return 'bg-green-500'
    if (status === 'configured') return 'bg-yellow-500'
    return 'bg-[#555]'
  }

  const statusLabel = (status: ConnectorStatus) => {
    if (status === 'connected') return 'green'
    if (status === 'configured') return 'yellow'
    return 'gray'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Connectors</h1>
        <p className="text-sm text-[#888]">70+ platform integrations</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total Connectors', value: stats.total },
          { label: 'Connected', value: stats.connected },
          { label: 'Configured', value: stats.configured },
          { label: 'Available', value: stats.available },
        ].map(s => (
          <div key={s.label} className="ob-glass rounded-xl p-5 text-center">
            <div className="text-2xl font-bold text-[#e5e5e5]">{s.value}</div>
            <div className="text-xs text-[#888] uppercase tracking-wider mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Search connectors..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#1e1e1e]">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
              activeCategory === cat
                ? 'border-blue-500 text-[#e5e5e5]'
                : 'border-transparent text-[#888] hover:text-[#e5e5e5] hover:border-[#555]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Connector Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map(c => (
          <div key={c.name} className="ob-glass rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold text-[#e5e5e5]">{c.name}</div>
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${statusDot(c.status)}`} />
            </div>
            <div className="flex items-center justify-between">
              <Badge tone={statusLabel(c.status) as any}>{c.status}</Badge>
              <span className="text-[10px] text-[#555] uppercase">{c.category}</span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-8 text-sm text-[#555]">No connectors match your search.</div>
        )}
      </div>
    </div>
  )
}
