'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { A, Badge, Button, Input, Textarea } from '@/components/ui'

const METRICS = [
  { key: 'touches', label: 'Touches', target: 100 },
  { key: 'ownerConversations', label: 'Owner conversations', target: 10 },
  { key: 'auditsBooked', label: 'Audits booked', target: 3 },
  { key: 'auditsCompleted', label: 'Audits completed', target: 2 },
  { key: 'proposalsSent', label: 'Proposals sent', target: 1 },
  { key: 'depositsCollected', label: 'Deposits collected', target: 1 },
  { key: 'monthlyRetainersSigned', label: 'Monthly retainers signed', target: 1 },
] as const

type MetricKey = (typeof METRICS)[number]['key']

type Entry = Record<MetricKey, number> & {
  date: string
  notes: string
  updatedAt: string
}

type ScoreboardResponse = {
  success: boolean
  today: Entry
  last7: Entry[]
  targets: Record<MetricKey, number>
  derived: {
    bookingRate: number
    closeRate: number
    upfrontCash: number
    monthlyCashFlow: number
    gapTo30k: number
    depositsNeededFor30k: number
  }
}

function blankEntry(): Entry {
  return {
    date: '',
    touches: 0,
    ownerConversations: 0,
    auditsBooked: 0,
    auditsCompleted: 0,
    proposalsSent: 0,
    depositsCollected: 0,
    monthlyRetainersSigned: 0,
    notes: '',
    updatedAt: '',
  }
}

function money(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
}

function ProgressBar({ value, target }: { value: number; target: number }) {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0
  return (
    <div className="h-2 w-full rounded-full bg-[#1a1a1a] overflow-hidden">
      <div
        className={pct >= 100 ? 'h-full bg-green-500' : pct >= 60 ? 'h-full bg-blue-500' : 'h-full bg-yellow-500'}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function AccountabilityScoreboard({ compact = false }: { compact?: boolean }) {
  const [data, setData] = useState<ScoreboardResponse | null>(null)
  const [draft, setDraft] = useState<Entry>(blankEntry())
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/api/scoreboard', { cache: 'no-store' })
    const json = await res.json()
    setData(json)
    if (json?.today) setDraft(json.today)
  }, [])

  useEffect(() => {
    load().catch(() => setStatus('Scoreboard unavailable'))
  }, [load])

  const completion = useMemo(() => {
    if (!data?.today) return 0
    const total = METRICS.reduce((sum, metric) => {
      const target = data.targets?.[metric.key] ?? metric.target
      return sum + Math.min(1, (data.today[metric.key] ?? 0) / target)
    }, 0)
    return Math.round((total / METRICS.length) * 100)
  }, [data])

  async function save() {
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/scoreboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Save failed')
      setData(json)
      setStatus('Saved')
      setTimeout(() => setStatus(null), 1800)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const today = data?.today ?? draft
  const targets = data?.targets

  return (
    <section className="ob-glass rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#e5e5e5] uppercase tracking-wider">Daily Close Scoreboard</h2>
            <Badge tone={completion >= 100 ? 'green' : completion >= 60 ? 'blue' : 'yellow'}>{completion}%</Badge>
          </div>
          <p className="text-xs text-[#888] mt-1">One scoreboard for door knocks, SMS, webinar, audits, proposals, deposits, and retainers.</p>
        </div>
        <div className="flex items-center gap-2">
          <A href="/playbooks" className="text-xs">Playbooks</A>
          <Button variant="secondary" className="text-xs" onClick={() => load()}>Refresh</Button>
          <Button className="text-xs" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save today'}</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[#888]">Upfront tracked</div>
          <div className="text-xl font-bold text-[#e5e5e5]">{money(data?.derived.upfrontCash ?? today.depositsCollected * 5000)}</div>
        </div>
        <div className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[#888]">Gap to $30K</div>
          <div className="text-xl font-bold text-[#e5e5e5]">{money(data?.derived.gapTo30k ?? 30000)}</div>
        </div>
        <div className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[#888]">Booking rate</div>
          <div className="text-xl font-bold text-[#e5e5e5]">{data?.derived.bookingRate ?? 0}%</div>
        </div>
        <div className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[#888]">New monthly cash flow</div>
          <div className="text-xl font-bold text-[#e5e5e5]">{money(data?.derived.monthlyCashFlow ?? today.monthlyRetainersSigned * 1500)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-7">
        {METRICS.map(metric => {
          const target = targets?.[metric.key] ?? metric.target
          return (
            <label key={metric.key} className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs text-[#888]">{metric.label}</span>
                <span className="text-[10px] text-[#555]">/{target}</span>
              </div>
              <Input
                type="number"
                min={0}
                value={draft[metric.key]}
                onChange={event => setDraft(prev => ({ ...prev, [metric.key]: Math.max(0, Number(event.target.value) || 0) }))}
                className="mb-2 text-base font-semibold"
              />
              <ProgressBar value={today[metric.key] ?? 0} target={target} />
            </label>
          )
        })}
      </div>

      {!compact && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label className="text-xs text-[#888] block mb-1">Daily notes / blockers</label>
            <Textarea
              rows={3}
              value={draft.notes}
              onChange={event => setDraft(prev => ({ ...prev, notes: event.target.value }))}
              placeholder="What worked, what blocked the close, who needs follow-up?"
            />
          </div>
          <div className="rounded-lg border border-[#1e1e1e] bg-[#0d0d0d] p-4 text-sm">
            <div className="font-semibold text-[#e5e5e5]">Today&apos;s rule</div>
            <p className="mt-2 text-[#888]">No day ends with activity alone. It ends with audits booked, proposals sent, or deposits collected.</p>
            <div className="mt-3 text-xs text-[#555]">Last saved: {today.updatedAt ? new Date(today.updatedAt).toLocaleString() : '--'}</div>
            {status && <div className="mt-2 text-xs text-blue-400">{status}</div>}
          </div>
        </div>
      )}
    </section>
  )
}
