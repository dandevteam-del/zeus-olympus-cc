'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui'

const MILESTONES = [
  { target: '$1K MRR', action: 'Pitch Deck', description: 'Build investor-ready pitch deck and financial model' },
  { target: '$5K MRR', action: 'Demo Content', description: 'Create demo videos, case studies, and white papers' },
  { target: '$10K MRR', action: 'Acquirer Outreach', description: 'Begin outreach to strategic acquirers and VCs' },
  { target: '$50K MRR', action: 'Full Push', description: 'Engage investment bankers, full acquisition process' },
]

const ACQUIRERS = [
  { name: 'NVIDIA NIM', fit: 'AI infrastructure — agent orchestration fits NIM ecosystem', status: 'Tracking' as const },
  { name: 'Salesforce', fit: 'CRM/AI agents — natural extension of Einstein AI platform', status: 'Tracking' as const },
  { name: 'HubSpot', fit: 'Marketing automation — AI skill library complements HubSpot ops', status: 'Tracking' as const },
  { name: 'ServiceTitan', fit: 'Vertical SaaS — AI agent deployment for field service', status: 'Tracking' as const },
  { name: 'Twilio', fit: 'Voice + messaging — multi-channel AI agent platform', status: 'Tracking' as const },
]

const MISSIONS = [
  { name: 'open-source', status: 'Planning', progress: 0 },
  { name: 'zeus-api', status: 'In Progress', progress: 25 },
  { name: 'meta-play', status: 'Planning', progress: 0 },
  { name: 'vertical-clones', status: 'Planning', progress: 0 },
]

interface AcquisitionData {
  kpis: { ruleOf40: number | null; ltvCac: number | null; ndr: number | null; magicNumber: number | null }
  milestones: Array<{ target: string; reached: boolean }>
  acquirers: Array<{ name: string; status: string }>
  missions: Array<{ name: string; status: string; progress: number }>
}

export default function AcquisitionPage() {
  const [data, setData] = useState<AcquisitionData | null>(null)

  useEffect(() => {
    fetch('/api/zeus/acquisition')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d) })
      .catch(() => {})
  }, [])

  const kpis = [
    { label: 'Rule of 40', value: data?.kpis?.ruleOf40 ?? 0, suffix: '' },
    { label: 'LTV:CAC Ratio', value: data?.kpis?.ltvCac, suffix: 'x' },
    { label: 'Net Dollar Retention', value: data?.kpis?.ndr, suffix: '%' },
    { label: 'Magic Number', value: data?.kpis?.magicNumber, suffix: '' },
  ]

  const isMilestoneReached = (index: number) => data?.milestones?.[index]?.reached ?? false
  const getAcquirerStatus = (name: string) => data?.acquirers?.find(a => a.name === name)?.status ?? 'Tracking'
  const getMission = (name: string) => data?.missions?.find(m => m.name === name)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold ob-gradient-text">Acquisition Readiness</h1>
        <p className="text-sm text-[#888]">Path to $1B — KPIs, milestones, acquirer targets</p>
      </div>

      {/* KPI Cards */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Key Metrics</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {kpis.map(kpi => (
            <div key={kpi.label} className="ob-glass rounded-xl p-5 ob-glow">
              <div className="text-xs text-[#888] uppercase tracking-wider mb-2">{kpi.label}</div>
              <div className="text-3xl font-bold text-[#e5e5e5]">
                {kpi.value != null ? `${kpi.value}${kpi.suffix}` : '--'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MRR Milestone Progress */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">MRR Milestone Progress</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="space-y-0">
            {MILESTONES.map((ms, i) => {
              const reached = isMilestoneReached(i)
              return (
                <div key={ms.target} className="flex gap-4">
                  {/* Timeline line + circle */}
                  <div className="flex flex-col items-center">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${reached ? 'border-green-500 bg-green-500' : 'border-[#555] bg-transparent'}`}>
                      {reached && <span className="text-[8px] text-white">&#10003;</span>}
                    </div>
                    {i < MILESTONES.length - 1 && <div className={`w-0.5 flex-1 min-h-[40px] ${reached ? 'bg-green-500/50' : 'bg-[#1e1e1e]'}`} />}
                  </div>
                  {/* Content */}
                  <div className="pb-6">
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-semibold ${reached ? 'text-green-400' : 'text-[#e5e5e5]'}`}>{ms.target}</span>
                      <span className="text-xs text-[#888]">{ms.action}</span>
                      <Badge tone={reached ? 'green' : 'gray'}>{reached ? 'Reached' : 'Pending'}</Badge>
                    </div>
                    <div className="text-xs text-[#555] mt-1">{ms.description}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Acquirer Targets */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Acquirer Targets</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {ACQUIRERS.map(acq => {
            const status = getAcquirerStatus(acq.name)
            return (
              <div key={acq.name} className="ob-glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-[#e5e5e5]">{acq.name}</div>
                  <Badge tone={status === 'Engaged' ? 'green' : status === 'Pitched' ? 'blue' : 'gray'}>{status}</Badge>
                </div>
                <div className="text-xs text-[#888]">{acq.fit}</div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Active Missions */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Active Missions</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[#888]">
                <tr>
                  <th className="p-2 text-xs">Mission</th>
                  <th className="p-2 text-xs">Status</th>
                  <th className="p-2 text-xs">Progress</th>
                </tr>
              </thead>
              <tbody>
                {MISSIONS.map(m => {
                  const mission = getMission(m.name) ?? m
                  return (
                    <tr key={m.name} className="border-t border-[#1e1e1e]">
                      <td className="p-2 text-xs text-[#e5e5e5] font-mono">{m.name}</td>
                      <td className="p-2 text-xs">
                        <Badge tone={mission.status === 'In Progress' ? 'blue' : mission.status === 'Complete' ? 'green' : 'gray'}>{mission.status}</Badge>
                      </td>
                      <td className="p-2 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 rounded-full bg-[#1e1e1e] overflow-hidden">
                            <div className="h-full rounded-full bg-blue-500" style={{ width: `${mission.progress}%` }} />
                          </div>
                          <span className="text-[#888] font-mono">{mission.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
