'use client'

import { DashboardShell } from '@/components/DashboardShell'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx } from 'clsx'
import { useState } from 'react'

const crmNav = [
  { href: '/crm', label: 'Overview', exact: true },
  { href: '/crm/leads', label: 'Leads' },
  { href: '/crm/pipeline', label: 'Pipeline' },
  { href: '/crm/campaigns', label: 'Campaigns' },
  { href: '/crm/workflows', label: 'Workflows' },
]

export default function CRMLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<string | null>(null)

  // Full-screen mode for workflow editor
  const isWorkflowEditor = pathname.match(/^\/crm\/workflows\/[^/]+$/)
  if (isWorkflowEditor) {
    return <>{children}</>
  }

  async function handleSync() {
    setSyncing(true)
    setSyncResult(null)
    try {
      const res = await fetch('/api/crm/sync', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        setSyncResult(`Synced: +${data.enrolled} new, ${data.skipped} skipped`)
      } else {
        setSyncResult('Sync failed: ' + data.error)
      }
    } catch {
      setSyncResult('Sync failed')
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncResult(null), 5000)
    }
  }

  return (
    <DashboardShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#e5e5e5]">CRM & Pipeline</h1>
            <p className="text-sm text-[#555] mt-1">Track leads through the sales pipeline</p>
          </div>
          <div className="flex items-center gap-3">
            {syncResult && (
              <span className="text-sm text-green-400 bg-green-900/20 px-3 py-1 rounded-full border border-green-500/30">
                {syncResult}
              </span>
            )}
            <button
              onClick={handleSync}
              disabled={syncing}
              className="px-4 py-2 ob-gradient-bg text-white text-sm rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {syncing ? 'Syncing...' : 'Sync Leads'}
            </button>
          </div>
        </div>

        {/* Sub-nav */}
        <div className="flex gap-1 border-b border-[#1e1e1e]">
          {crmNav.map(item => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
                  isActive
                    ? 'border-[#3d7eff] text-[#e5e5e5]'
                    : 'border-transparent text-[#888] hover:text-[#e5e5e5] hover:border-[#555]'
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </div>

        <div>{children}</div>
      </div>
    </DashboardShell>
  )
}
