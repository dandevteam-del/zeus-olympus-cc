'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx } from 'clsx'
import { DashboardShell } from '@/components/DashboardShell'

const callingNav = [
  { href: '/calling', label: 'Dial Pad', exact: true },
  { href: '/calling/profiles', label: 'Profiles' },
  { href: '/calling/voice-config', label: 'Voice Config' },
  { href: '/calling/campaigns', label: 'Campaigns' },
  { href: '/calling/calls', label: 'Call History' },
  { href: '/calling/contacts', label: 'Contacts' },
  { href: '/calling/templates', label: 'Templates' },
]

export default function CallingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <DashboardShell>
      <div>
        <div className="mb-6">
          <h1 className="text-lg font-semibold text-gray-900">Calling Center</h1>
          <p className="text-sm text-gray-500">Rapid Dial & Power Dialer</p>
        </div>
        <div className="mb-6 flex gap-1 border-b border-gray-200">
          {callingNav.map(item => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'px-3 py-2 text-sm font-medium border-b-2 -mb-px',
                  active
                    ? 'border-gray-900 text-gray-900'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
        {children}
      </div>
    </DashboardShell>
  )
}
