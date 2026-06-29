import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

export const runtime = 'nodejs'

const SCOREBOARD_FILE = path.join(os.homedir(), '.zeus', 'outreach-scoreboard.json')

const METRIC_KEYS = [
  'touches',
  'ownerConversations',
  'auditsBooked',
  'auditsCompleted',
  'proposalsSent',
  'depositsCollected',
  'monthlyRetainersSigned',
] as const

type MetricKey = (typeof METRIC_KEYS)[number]

type ScoreboardEntry = Record<MetricKey, number> & {
  date: string
  notes: string
  updatedAt: string
}

type ScoreboardStore = {
  version: number
  entries: ScoreboardEntry[]
}

const DAILY_TARGETS: Record<MetricKey, number> = {
  touches: 100,
  ownerConversations: 10,
  auditsBooked: 3,
  auditsCompleted: 2,
  proposalsSent: 1,
  depositsCollected: 1,
  monthlyRetainersSigned: 1,
}

function todayKey() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const get = (type: string) => parts.find(part => part.type === type)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}`
}

function emptyEntry(date = todayKey()): ScoreboardEntry {
  return {
    date,
    touches: 0,
    ownerConversations: 0,
    auditsBooked: 0,
    auditsCompleted: 0,
    proposalsSent: 0,
    depositsCollected: 0,
    monthlyRetainersSigned: 0,
    notes: '',
    updatedAt: new Date().toISOString(),
  }
}

async function readStore(): Promise<ScoreboardStore> {
  try {
    const raw = await fs.readFile(SCOREBOARD_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      version: 1,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    }
  } catch {
    return { version: 1, entries: [] }
  }
}

async function writeStore(store: ScoreboardStore) {
  await fs.mkdir(path.dirname(SCOREBOARD_FILE), { recursive: true })
  await fs.writeFile(SCOREBOARD_FILE, JSON.stringify(store, null, 2))
}

function summarize(entries: ScoreboardEntry[]) {
  const today = entries.find(entry => entry.date === todayKey()) ?? emptyEntry()
  const last7 = entries.slice(-7)
  const totals = last7.reduce((acc, entry) => {
    for (const key of METRIC_KEYS) acc[key] += Number(entry[key] ?? 0)
    return acc
  }, { ...emptyEntry('totals'), date: 'totals', notes: '', updatedAt: '' })

  const closeRate = today.auditsCompleted > 0
    ? Math.round((today.depositsCollected / today.auditsCompleted) * 100)
    : 0

  const bookingRate = today.ownerConversations > 0
    ? Math.round((today.auditsBooked / today.ownerConversations) * 100)
    : 0

  const monthlyCashFlow = today.monthlyRetainersSigned * 1500
  const upfrontCash = today.depositsCollected * 5000

  return {
    today,
    last7,
    totals,
    targets: DAILY_TARGETS,
    derived: {
      bookingRate,
      closeRate,
      upfrontCash,
      monthlyCashFlow,
      gapTo30k: Math.max(0, 30000 - upfrontCash),
      depositsNeededFor30k: Math.max(0, 6 - today.depositsCollected),
    },
  }
}

export async function GET() {
  const store = await readStore()
  return NextResponse.json({ success: true, ...summarize(store.entries) })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const date = typeof body.date === 'string' && body.date ? body.date : todayKey()
    const store = await readStore()
    const existing = store.entries.find(entry => entry.date === date)
    const next = existing ?? emptyEntry(date)

    for (const key of METRIC_KEYS) {
      if (body[key] !== undefined) next[key] = Math.max(0, Number(body[key]) || 0)
    }

    if (body.notes !== undefined) next.notes = String(body.notes ?? '')
    next.updatedAt = new Date().toISOString()

    const entries = existing
      ? store.entries.map(entry => (entry.date === date ? next : entry))
      : [...store.entries, next]

    entries.sort((a, b) => a.date.localeCompare(b.date))
    const updated = { version: 1, entries: entries.slice(-120) }
    await writeStore(updated)

    return NextResponse.json({ success: true, ...summarize(updated.entries) })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save scoreboard'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
