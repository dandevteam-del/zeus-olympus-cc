'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx } from 'clsx'

const signOut = (_opts?: any) => { window.location.href = '/login' }

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: '\u2B21' },
  { href: '/scoreboard', label: 'Scoreboard', icon: '\uD83D\uDCCA' },
  { href: '/platform', label: 'App Builder', icon: '\uD83D\uDE80' },
  { href: '/crm', label: 'CRM', icon: '\u25C8' },
  { href: '/zeus', label: 'Olympus / Zeus', icon: '\u26A1' },
  { href: '/calling', label: 'Calling', icon: '\u25C9' },
  { href: '/skills', label: 'Skills', icon: '\u25C7' },
  { href: '/jobs', label: 'Jobs', icon: '\u25A3' },
  { href: '/logs', label: 'Logs', icon: '\u25A4' },
  { href: '/health', label: 'Health', icon: '\u25CE' },
  { href: '/jarvis', label: 'JARVIS Command', icon: '\u25CE' },
  { href: '/video-forge', label: 'Video Forge', icon: '\uD83C\uDFAC' },
  { href: '/auto-debugger', label: 'Auto Debugger', icon: '\uD83D\uDD27' },
  { href: '/outreach', label: 'Outreach', icon: '\uD83D\uDCE7' },
  { href: '/playbooks', label: 'Playbooks', icon: '\uD83D\uDCD6' },
  { href: '/billing', label: 'Billing', icon: '\uD83D\uDCB0' },
  { href: '/olympus', label: 'Olympus', icon: '\u26A1' },
  { href: '/industry-domination', label: 'Industry Intel', icon: '\uD83C\uDFAF' },
  { href: '/economic-hitman', label: 'Economic Hitman', icon: '\uD83D\uDC80' },
  { href: '/acquisition', label: 'Acquisition', icon: '\uD83C\uDFE6' },
  { href: '/benchmarks', label: 'Benchmarks', icon: '\uD83D\uDCCA' },
  { href: '/trading-floor', label: 'Trading Floor', icon: '\u25C9' },
  { href: '/connectors', label: 'Connectors', icon: '\uD83D\uDD0C' },
  { href: '/templates', label: 'Templates', icon: '\uD83D\uDCC4' },
  { href: '/scans', label: 'Scans', icon: '\uD83D\uDD0D' },
  { href: '/exodus', label: 'Exodus', icon: '\uD83D\uDEEB' },
  { href: '/crons', label: 'Crons', icon: '\u23F0' },
  { href: '/code-graph', label: 'Code Graph', icon: '\uD83E\uDDE0' },
]

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="flex">
        <aside className="w-72 min-h-screen border-r border-[#1e1e1e] bg-[#111111] p-4 flex flex-col">
          <div className="mb-8 flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-lg ob-gradient-bg flex items-center justify-center text-white font-bold text-sm">OB</div>
            <div>
              <div className="text-sm font-bold ob-gradient-text">OpulentBots</div>
              <div className="text-[10px] text-[#888] tracking-wider uppercase">Control Center</div>
            </div>
          </div>

          <nav className="space-y-1 flex-1">
            {nav.map(item => {
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-150',
                    active
                      ? 'ob-gradient-bg text-white shadow-lg shadow-blue-500/20'
                      : 'text-[#888] hover:text-[#e5e5e5] hover:bg-[#1a1a1a]'
                  )}
                >
                  <span className="text-xs opacity-60">{item.icon}</span>
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="mt-auto border-t border-[#1e1e1e] pt-4">
            <button
              className="text-sm text-[#666] hover:text-[#e5e5e5] transition-colors"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              Sign out
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6 bg-[#0a0a0a]">{children}</main>
      </div>
    </div>
  )
}
