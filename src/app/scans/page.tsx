'use client'

import { Badge } from '@/components/ui'

const scans = [
  { name: 'Lovable.dev', slug: 'lovable-dev', category: 'AI App Builder', status: 'completed' },
  { name: 'OpulentBots.ai', slug: 'opulentbots-ai', category: 'Our Platform', status: 'completed' },
  { name: 'VibeAppScanner.com', slug: 'vibeappscanner-com', category: 'Scanner Tool', status: 'completed' },
  { name: 'TWBCC.com', slug: 'www-twbcc-com', category: 'Client Site', status: 'completed' },
]

export default function ScansPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Site Scans</h1>
        <p className="text-sm text-[#888]">Competitive intelligence — archived site scans and analysis</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {scans.map(scan => (
          <a
            key={scan.slug}
            href={`/scans/${scan.slug}/index.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="ob-glass rounded-xl p-5 hover:border-blue-500/50 transition-all block"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-[#e5e5e5]">{scan.name}</h3>
              <Badge tone="green">Completed</Badge>
            </div>
            <p className="text-xs text-[#888]">{scan.category}</p>
            <p className="text-xs text-[#555] mt-2">Click to view archived scan →</p>
          </a>
        ))}
      </div>
    </div>
  )
}
