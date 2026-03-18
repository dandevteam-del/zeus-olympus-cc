'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '../../components/ui'

interface Client {
  id: string
  name: string
  plan: string
  mrr: number
  status: string
  lastPayment: string
}

interface BillingData {
  stats: { mrr: number; activeClients: number; pendingInvoices: number; totalRevenue: number }
  clients: Client[]
  revenueHistory: { month: string; amount: number }[]
}

const FALLBACK: BillingData = {
  stats: { mrr: 0, activeClients: 0, pendingInvoices: 0, totalRevenue: 0 },
  clients: [],
  revenueHistory: [],
}

export default function BillingPage() {
  const [data, setData] = useState<BillingData>(FALLBACK)

  useEffect(() => {
    fetch('/api/billing/overview')
      .then(r => r.json())
      .then(d => setData({ ...FALLBACK, ...d }))
      .catch(() => {})
  }, [])

  const statusTone = (s: string) => {
    const sl = s.toLowerCase()
    if (sl === 'active') return 'green' as const
    if (sl === 'trial') return 'blue' as const
    if (sl === 'churned' || sl === 'cancelled') return 'red' as const
    return 'gray' as const
  }

  const fmtCurrency = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

  const stats = [
    { label: 'MRR', value: fmtCurrency(data.stats.mrr) },
    { label: 'Active Clients', value: data.stats.activeClients },
    { label: 'Pending Invoices', value: data.stats.pendingInvoices },
    { label: 'Total Revenue', value: fmtCurrency(data.stats.totalRevenue) },
  ]

  const maxRevenue = Math.max(...(data.revenueHistory.length > 0 ? data.revenueHistory.map(r => r.amount) : [1]))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Billing &amp; Revenue</h1>
        <p className="text-sm text-[#888]">Client billing, invoices, and revenue tracking.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(s => (
          <div key={s.label} className="ob-glass rounded-xl p-5 ob-glow text-center">
            <div className="text-2xl font-bold text-[#e5e5e5]">{s.value}</div>
            <div className="text-[10px] text-[#888] uppercase tracking-wider mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Clients Table */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Clients</h2>
        <div className="ob-glass rounded-xl p-5 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#888]">
              <tr>
                <th className="p-2 text-xs">Name</th>
                <th className="p-2 text-xs">Plan</th>
                <th className="p-2 text-xs">MRR</th>
                <th className="p-2 text-xs">Status</th>
                <th className="p-2 text-xs">Last Payment</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.length === 0 ? (
                <tr><td className="p-4 text-[#555]" colSpan={5}>No clients yet.</td></tr>
              ) : (
                data.clients.map(c => (
                  <tr key={c.id} className="border-t border-[#1e1e1e]">
                    <td className="p-2 text-[#e5e5e5]">{c.name}</td>
                    <td className="p-2 text-[#e5e5e5]">{c.plan}</td>
                    <td className="p-2 text-[#e5e5e5] font-mono">{fmtCurrency(c.mrr)}</td>
                    <td className="p-2"><Badge tone={statusTone(c.status)}>{c.status.toUpperCase()}</Badge></td>
                    <td className="p-2 text-xs text-[#888]">{c.lastPayment ? new Date(c.lastPayment).toLocaleDateString() : '--'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Actions + Revenue Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Quick Actions</h2>
          <div className="ob-glass rounded-xl p-5 flex gap-3">
            <Button variant="primary">Create Invoice</Button>
            <Button variant="secondary">View Plans</Button>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Revenue (Last 6 Months)</h2>
          <div className="ob-glass rounded-xl p-5">
            {data.revenueHistory.length === 0 ? (
              <div className="text-xs text-[#555]">No revenue data available.</div>
            ) : (
              <div className="flex items-end gap-2 h-32">
                {data.revenueHistory.slice(-6).map(r => {
                  const pct = maxRevenue > 0 ? (r.amount / maxRevenue) * 100 : 0
                  return (
                    <div key={r.month} className="flex-1 flex flex-col items-center gap-1">
                      <div className="text-[10px] text-[#888] font-mono">{fmtCurrency(r.amount)}</div>
                      <div className="w-full rounded-t ob-gradient-bg" style={{ height: `${Math.max(pct, 4)}%` }} />
                      <div className="text-[10px] text-[#555]">{r.month}</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
