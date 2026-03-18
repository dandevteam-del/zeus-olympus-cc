'use client'

import { useMemo } from 'react'
import { A, Badge } from '@/components/ui'

type Node = {
  id: string
  name: string
  tier: number
  unlocked?: boolean
  desc: string
  unlocks?: string[]
}

const NODES: Node[] = [
  {
    id: 'core-ingestion',
    name: 'Skill Ingestion',
    tier: 1,
    unlocked: true,
    desc: 'Upload ZIP -> safely extract -> index files -> queue jobs.'
  },
  {
    id: 'core-install',
    name: 'Skill Install',
    tier: 2,
    unlocked: true,
    desc: 'Install extracted skills into workspace ./skills for Zeus discovery.'
  },
  {
    id: 'gateway-reload',
    name: 'Gateway Reload Ritual',
    tier: 3,
    unlocked: true,
    desc: 'Stage a restart step (manual) to load newly installed skills.'
  },
  {
    id: 'visual-craft',
    name: 'Visual Crafting',
    tier: 10,
    desc: 'Landing pages, aesthetic UI kits, design systems, and "ship-ready" web output.'
  },
  {
    id: 'dealflow-hunter',
    name: 'Dealflow Hunter',
    tier: 20,
    desc: 'Source -> enrich -> qualify targets (with explicit approval for outreach).'
  },
  {
    id: 'underwriting-sage',
    name: 'Underwriting Sage',
    tier: 25,
    desc: 'Normalize financials, detect risk, build lender/buyer-grade narratives.'
  }
]

function tierColor(tier: number) {
  if (tier <= 3) return 'gray'
  if (tier <= 10) return 'blue'
  if (tier <= 25) return 'purple'
  return 'yellow'
}

export default function SkillTreePage() {
  const grouped = useMemo(() => {
    const m = new Map<number, Node[]>()
    for (const n of NODES) {
      if (!m.has(n.tier)) m.set(n.tier, [])
      m.get(n.tier)!.push(n)
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0])
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Skill Tree</h1>
            <p className="mt-2 text-sm text-slate-300">
              This is the "RPG layer": capabilities are unlocked by installed skills + verified workflows.
            </p>
          </div>
          <div className="text-sm">
            <A href="/dashboard">Back to Dashboard</A>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {grouped.map(([tier, nodes]) => (
            <div key={tier} className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Tier {tier}</div>
                <Badge tone={tierColor(tier) as any}>T{tier}</Badge>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {nodes.map(n => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-4 ${
                      n.unlocked
                        ? 'border-emerald-800 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-950/20 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold">{n.name}</div>
                      {n.unlocked ? <span className="text-xs text-emerald-300">UNLOCKED</span> : <span className="text-xs text-slate-400">LOCKED</span>}
                    </div>
                    <div className="mt-2 text-sm text-slate-300">{n.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-slate-800 bg-slate-950/40 p-5 text-sm text-slate-300">
          Next: we will make this look like an actual game map (nodes, paths, hover tooltips, unlock animations) and tie unlocks to real installs + passing health checks.
        </div>
      </div>
    </div>
  )
}
