'use client'

import { useState, useMemo } from 'react'
import { Badge, Button, Input, Textarea } from '@/components/ui'
import { AccountabilityScoreboard } from '@/components/dashboard/AccountabilityScoreboard'

/* ------------------------------------------------------------------ */
/*  DATA                                                               */
/* ------------------------------------------------------------------ */

const INDUSTRIES = [
  'roofing', 'hvac', 'dental', 'insurance', 'real-estate', 'legal',
  'plumbing', 'auto-body', 'barbershops', 'restaurants', 'med-spas',
  'contractors', 'dispensary',
] as const

type Industry = (typeof INDUSTRIES)[number]

const INDUSTRY_PAIN: Record<Industry, string> = {
  roofing: 'missed leads and slow follow-up after storms',
  hvac: 'seasonal call spikes overwhelming your front desk',
  dental: 'no-shows and last-minute cancellations',
  insurance: 'quoting turnaround taking days instead of minutes',
  'real-estate': 'leads going cold before your agents respond',
  legal: 'intake calls going to voicemail after hours',
  plumbing: 'emergency calls getting lost on nights and weekends',
  'auto-body': 'estimate follow-ups falling through the cracks',
  barbershops: 'booking chaos and double-bookings',
  restaurants: 'reservation management and review responses',
  'med-spas': 'consultation bookings and follow-up sequences',
  contractors: 'bid follow-ups getting forgotten',
  dispensary: 'order status inquiries flooding your staff',
}

interface Touchpoint {
  day: number
  channel: 'email' | 'sms' | 'call' | 'ringless_vm' | 'digital_product' | 'branded_email'
  label: string
  nepqType?: 'situation' | 'problem' | 'implication' | 'need-payoff'
  template?: string
}

interface Playbook {
  id: string
  name: string
  revenue: string
  duration: string
  durationDays: number
  framework: string
  phases: string[]
  channels: string[]
  stats: { campaigns: string; revenue: string; conversion: string }
  touchpoints: Touchpoint[]
}

const PLAYBOOKS: Playbook[] = [
  {
    id: '10k',
    name: '$10K Blitz',
    revenue: '$10,000',
    duration: '48h',
    durationDays: 2,
    framework: 'Urgency',
    phases: ['BLAST', 'CALL', 'VALUE', 'BOOK', 'CLOSE', 'ESCALATE', 'FINAL'],
    channels: ['email', 'sms', 'call'],
    stats: { campaigns: '--', revenue: '--', conversion: '--' },
    touchpoints: [
      { day: 1, channel: 'email', label: 'Urgency Blast Email' },
      { day: 1, channel: 'sms', label: 'Intro SMS' },
      { day: 1, channel: 'call', label: 'Speed-to-Lead Call', nepqType: 'situation' },
      { day: 1, channel: 'email', label: 'Value Stack Email' },
      { day: 2, channel: 'sms', label: 'Booking Nudge SMS' },
      { day: 2, channel: 'call', label: 'Close Call', nepqType: 'need-payoff' },
      { day: 2, channel: 'email', label: 'Final Offer Email' },
    ],
  },
  {
    id: '15k',
    name: '$15K Reciprocity',
    revenue: '$15,000',
    duration: '14d',
    durationDays: 14,
    framework: 'Reciprocity',
    phases: ['GIVE', 'PROVE', 'CLOSE'],
    channels: ['email', 'sms', 'call', 'digital_product'],
    stats: { campaigns: '--', revenue: '--', conversion: '--' },
    touchpoints: [
      { day: 1, channel: 'email', label: 'Free Resource Email' },
      { day: 1, channel: 'sms', label: 'Intro SMS' },
      { day: 2, channel: 'digital_product', label: 'Industry Playbook Delivery' },
      { day: 4, channel: 'sms', label: 'Follow-up SMS' },
      { day: 5, channel: 'call', label: 'Value Call', nepqType: 'situation' },
      { day: 7, channel: 'email', label: 'Case Study Email' },
      { day: 10, channel: 'call', label: 'Proof Call', nepqType: 'implication' },
      { day: 12, channel: 'email', label: 'Proposal Email' },
      { day: 14, channel: 'call', label: 'Close Call', nepqType: 'need-payoff' },
    ],
  },
  {
    id: '20k',
    name: '$20K NEPQ',
    revenue: '$20,000',
    duration: '21d',
    durationDays: 21,
    framework: 'NEPQ',
    phases: ['CONNECT', 'PROBE', 'PRESENT', 'CLOSE'],
    channels: ['email', 'branded_email', 'sms', 'call', 'ringless_vm', 'digital_product'],
    stats: { campaigns: '--', revenue: '--', conversion: '--' },
    touchpoints: [
      { day: 1, channel: 'branded_email', label: 'Branded Intro Email', template: 'branded_intro' },
      { day: 1, channel: 'sms', label: 'Inbox Nudge SMS', template: 'sms_day1' },
      { day: 1, channel: 'ringless_vm', label: 'Ringless Voicemail Drop' },
      { day: 2, channel: 'call', label: 'NEPQ Discovery Call', nepqType: 'situation', template: 'call_day2' },
      { day: 3, channel: 'digital_product', label: 'Industry Playbook Delivery' },
      { day: 4, channel: 'sms', label: 'Playbook Follow-up SMS', template: 'sms_day4' },
      { day: 5, channel: 'email', label: 'Pain Point Deep-Dive Email' },
      { day: 6, channel: 'call', label: 'Problem Awareness Call', nepqType: 'problem' },
      { day: 7, channel: 'branded_email', label: 'Case Study Email' },
      { day: 8, channel: 'sms', label: 'ROI Calculator SMS', template: 'sms_day8' },
      { day: 9, channel: 'call', label: 'Implication Call', nepqType: 'implication', template: 'call_day9' },
      { day: 10, channel: 'email', label: 'Social Proof Email' },
      { day: 11, channel: 'ringless_vm', label: 'Warm VM — Checking In' },
      { day: 12, channel: 'sms', label: 'Quick Question SMS' },
      { day: 13, channel: 'branded_email', label: 'Branded Proposal Email', template: 'branded_proposal' },
      { day: 14, channel: 'call', label: 'Proposal Walkthrough Call', nepqType: 'need-payoff' },
      { day: 15, channel: 'sms', label: 'Proposal Follow-up SMS' },
      { day: 16, channel: 'email', label: 'Objection Handling Email' },
      { day: 17, channel: 'call', label: 'Decision-Maker Call', nepqType: 'need-payoff' },
      { day: 18, channel: 'branded_email', label: 'Limited Offer Email', template: 'branded_limited' },
      { day: 19, channel: 'sms', label: 'Deadline Reminder SMS' },
      { day: 20, channel: 'call', label: 'Final Close Call', nepqType: 'need-payoff' },
      { day: 21, channel: 'email', label: 'Breakup Email' },
    ],
    },
  {
    id: '30k',
    name: '$30K Challenger',
    revenue: '$30,000',
    duration: '7d',
    durationDays: 7,
    framework: 'Challenger',
    phases: ['DIAGNOSE', 'CALL', 'TEACH', 'PROPOSE', 'PROOF', 'CLOSE', 'BREAKUP'],
    channels: ['email', 'sms', 'call'],
    stats: { campaigns: '--', revenue: '--', conversion: '--' },
    touchpoints: [
      { day: 1, channel: 'email', label: 'Diagnostic Email' },
      { day: 1, channel: 'sms', label: 'Challenger Intro SMS' },
      { day: 2, channel: 'call', label: 'Challenger Discovery Call', nepqType: 'problem' },
      { day: 3, channel: 'email', label: 'Teaching Email' },
      { day: 4, channel: 'call', label: 'Proposal Call', nepqType: 'implication' },
      { day: 5, channel: 'email', label: 'Proof Email' },
      { day: 5, channel: 'sms', label: 'Proof Nudge SMS' },
      { day: 6, channel: 'call', label: 'Close Call', nepqType: 'need-payoff' },
      { day: 7, channel: 'email', label: 'Breakup Email' },
      { day: 7, channel: 'sms', label: 'Final SMS' },
    ],
  },
  {
    id: '50k',
    name: '$50K Revenue Machine',
    revenue: '$50,000',
    duration: '30d',
    durationDays: 30,
    framework: 'Revenue Machine',
    phases: ['FOUNDATION', 'VELOCITY', 'COMPOUND', 'HARVEST'],
    channels: ['email', 'branded_email', 'sms', 'call', 'ringless_vm', 'digital_product'],
    stats: { campaigns: '--', revenue: '--', conversion: '--' },
    touchpoints: [
      { day: 1, channel: 'branded_email', label: 'Foundation Intro Email' },
      { day: 1, channel: 'sms', label: 'Welcome SMS' },
      { day: 1, channel: 'ringless_vm', label: 'Intro Voicemail' },
      { day: 2, channel: 'digital_product', label: 'Comprehensive Industry Report' },
      { day: 3, channel: 'call', label: 'Foundation Call', nepqType: 'situation' },
      { day: 5, channel: 'email', label: 'Velocity Email 1' },
      { day: 7, channel: 'call', label: 'Velocity Call', nepqType: 'problem' },
      { day: 10, channel: 'branded_email', label: 'Mid-Campaign Value Email' },
      { day: 12, channel: 'sms', label: 'ROI Check-in SMS' },
      { day: 14, channel: 'call', label: 'Compound Call', nepqType: 'implication' },
      { day: 17, channel: 'email', label: 'Case Study Blast' },
      { day: 20, channel: 'branded_email', label: 'Proposal Email' },
      { day: 22, channel: 'call', label: 'Proposal Walkthrough', nepqType: 'need-payoff' },
      { day: 25, channel: 'sms', label: 'Urgency SMS' },
      { day: 27, channel: 'call', label: 'Decision Call', nepqType: 'need-payoff' },
      { day: 30, channel: 'email', label: 'Harvest Close Email' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  TEMPLATES                                                          */
/* ------------------------------------------------------------------ */

const EMAIL_TEMPLATES: Record<string, string> = {
  branded_intro: `<div style="font-family:Arial;max-width:600px;margin:0 auto;background:#111;color:#e5e5e5;border-radius:12px;overflow:hidden">
  <div style="background:linear-gradient(135deg,#3d7eff,#7b4fff);padding:32px;text-align:center">
    <h1 style="margin:0;font-size:24px;color:#fff">{{company}}, Meet Your AI Team</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px">The future of {{industry}} is here</p>
  </div>
  <div style="padding:24px">
    <p>Hey {{first_name}},</p>
    <p>Quick question — how many hours does your team spend on {{pain_point}} every week?</p>
    <p>We built an AI system that handles it automatically. {{competitor}} is already using something similar.</p>
    <p><strong>I put together a free playbook</strong> showing exactly how {{industry}} businesses are using AI to cut costs by 40% and double their response time.</p>
    <a href="#" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#3d7eff,#7b4fff);color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:16px 0">Download Free Playbook →</a>
    <p style="color:#888;font-size:13px">No pitch, no strings. Just value.</p>
  </div>
</div>`,
  branded_proposal: `<div style="font-family:Arial;max-width:600px;margin:0 auto;background:#111;color:#e5e5e5;border-radius:12px;overflow:hidden">
  <div style="background:linear-gradient(135deg,#10b981,#059669);padding:32px;text-align:center">
    <h1 style="margin:0;font-size:24px;color:#fff">Your Custom AI Proposal</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px">Built specifically for {{company}}</p>
  </div>
  <div style="padding:24px">
    <p>{{first_name}},</p>
    <p>Based on our conversations, here's what an AI deployment would look like for {{company}}:</p>
    <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin:16px 0">
      <h3 style="margin:0 0 8px;color:#10b981">Starter — $2,500/mo</h3>
      <ul style="margin:0;padding-left:20px;color:#888;font-size:13px"><li>AI Receptionist (24/7)</li><li>Lead follow-up automation</li><li>Review generation</li></ul>
    </div>
    <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin:16px 0">
      <h3 style="margin:0 0 8px;color:#3d7eff">Pro — $4,500/mo</h3>
      <ul style="margin:0;padding-left:20px;color:#888;font-size:13px"><li>Everything in Starter</li><li>Outbound campaigns</li><li>CRM automation</li><li>Monthly strategy calls</li></ul>
    </div>
    <a href="#" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:16px 0">Book a 15-Min Walkthrough →</a>
  </div>
</div>`,
  branded_limited: `<div style="font-family:Arial;max-width:600px;margin:0 auto;background:#111;color:#e5e5e5;border-radius:12px;overflow:hidden">
  <div style="background:linear-gradient(135deg,#ef4444,#dc2626);padding:32px;text-align:center">
    <h1 style="margin:0;font-size:24px;color:#fff">\u23F0 Offer Expires in 48 Hours</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px">Special pricing for {{company}}</p>
  </div>
  <div style="padding:24px">
    <p>{{first_name}},</p>
    <p>I wanted to give you a heads up — the pricing I shared is only available through Friday.</p>
    <p>After that, setup fees go from <s>$0</s> to $1,500 and monthly rates increase 20%.</p>
    <p>If {{pain_point}} is still costing you time and money, now is the time to fix it.</p>
    <a href="#" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:16px 0">Lock In Current Pricing →</a>
    <p style="color:#555;font-size:12px">3 spots remaining at this rate</p>
  </div>
</div>`,
}

const SMS_TEMPLATES: Record<string, string> = {
  sms_day1: 'Hey {{first_name}}, just sent you something for {{company}} \u2014 check your inbox \uD83D\uDCE7',
  sms_day4: '{{first_name}} \u2014 did you get a chance to check out the playbook? Curious what you thought',
  sms_day8: 'Built a quick ROI calc for {{company}} \u2014 shows you\'d save ~${{roi_number}}/mo with AI. Want me to walk you through it?',
}

const CALL_TEMPLATES: Record<string, string> = {
  call_day2: 'Hi {{first_name}}, this is [name] from OpulentBots. I noticed {{company}} is in the {{industry}} space \u2014 what\'s your biggest challenge right now when it comes to {{pain_point}}?',
  call_day9: '{{first_name}}, when leads slip through the cracks at {{company}}, what does that typically cost you per month?',
}

const CHANNEL_ICONS: Record<string, string> = {
  email: '\uD83D\uDCE7',
  branded_email: '\uD83D\uDCE7',
  sms: '\uD83D\uDCAC',
  call: '\uD83D\uDCDE',
  ringless_vm: '\uD83D\uDCF1',
  digital_product: '\uD83D\uDCC4',
}

const CHANNEL_LABELS: Record<string, string> = {
  email: 'Email',
  branded_email: 'Branded Email',
  sms: 'SMS',
  call: 'Call',
  ringless_vm: 'Ringless VM',
  digital_product: 'Digital Product',
}

const NEPQ_TONES: Record<string, 'blue' | 'yellow' | 'red' | 'green'> = {
  situation: 'blue',
  problem: 'yellow',
  implication: 'red',
  'need-payoff': 'green',
}

/* ------------------------------------------------------------------ */
/*  HELPERS                                                            */
/* ------------------------------------------------------------------ */

function interpolate(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`)
}

function highlightVars(tpl: string): React.ReactNode[] {
  const parts = tpl.split(/(\{\{\w+\}\})/)
  return parts.map((p, i) =>
    /^\{\{\w+\}\}$/.test(p) ? (
      <span key={i} className="text-blue-400 font-semibold">{p}</span>
    ) : (
      <span key={i}>{p}</span>
    )
  )
}

/* ------------------------------------------------------------------ */
/*  COMPONENTS                                                         */
/* ------------------------------------------------------------------ */

function PhaseTimeline({ phases, compact }: { phases: string[]; compact?: boolean }) {
  return (
    <div className="flex items-center gap-0 overflow-x-auto py-2">
      {phases.map((phase, i) => (
        <div key={phase} className="flex items-center shrink-0">
          <div className="flex flex-col items-center">
            <div className={`w-3 h-3 rounded-full ${i === 0 ? 'ob-gradient-bg' : 'bg-[#333]'} ring-2 ring-[#0a0a0a]`} />
            {!compact && (
              <span className="text-[10px] text-[#555] mt-1 whitespace-nowrap">{phase}</span>
            )}
          </div>
          {i < phases.length - 1 && (
            <div className="w-6 h-px bg-[#333] mx-0.5" />
          )}
        </div>
      ))}
    </div>
  )
}

function ChannelChips({ channels }: { channels: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {channels.map(ch => (
        <span key={ch} className="text-xs bg-[#1a1a1a] rounded-md px-2 py-0.5 text-[#888] border border-[#222]">
          {CHANNEL_ICONS[ch] ?? ''} {CHANNEL_LABELS[ch] ?? ch}
        </span>
      ))}
    </div>
  )
}

/* ---- Playbook Card ---- */
function PlaybookCard({ pb, onView, onLaunch }: { pb: Playbook; onView: () => void; onLaunch: () => void }) {
  return (
    <div className="ob-glass rounded-xl p-5 flex flex-col gap-4 hover:border-[#333] transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-semibold ob-gradient-text">{pb.name}</h3>
          <p className="text-sm text-[#888] mt-0.5">Target: {pb.revenue}</p>
        </div>
        <Badge tone="blue">{pb.duration}</Badge>
      </div>

      <div className="flex items-center gap-2">
        <Badge tone="gray">{pb.framework}</Badge>
        <span className="text-xs text-[#555]">{pb.touchpoints.length} touchpoints</span>
      </div>

      <PhaseTimeline phases={pb.phases} />

      <ChannelChips channels={pb.channels} />

      <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#1e1e1e]">
        {[
          { label: 'Campaigns Run', value: pb.stats.campaigns },
          { label: 'Revenue Generated', value: pb.stats.revenue },
          { label: 'Conversion Rate', value: pb.stats.conversion },
        ].map(s => (
          <div key={s.label} className="text-center">
            <div className="text-sm font-semibold text-[#e5e5e5]">{s.value}</div>
            <div className="text-[10px] text-[#555]">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="secondary" className="flex-1" onClick={onView}>View Details</Button>
        <Button className="flex-1 bg-gradient-to-r from-green-600 to-emerald-500 hover:opacity-90" onClick={onLaunch}>Launch</Button>
      </div>
    </div>
  )
}

/* ---- Grid View ---- */
function PlaybookGrid({ onSelect, onLaunch }: { onSelect: (id: string) => void; onLaunch: (id: string) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold ob-gradient-text">Playbooks</h1>
          <p className="text-sm text-[#888] mt-1">Revenue-generating outreach sequences with multi-channel touchpoints</p>
        </div>
        <Badge tone="blue">{PLAYBOOKS.length} Playbooks</Badge>
      </div>

      <div className="mb-6">
        <AccountabilityScoreboard compact />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {PLAYBOOKS.map(pb => (
          <PlaybookCard key={pb.id} pb={pb} onView={() => onSelect(pb.id)} onLaunch={() => onLaunch(pb.id)} />
        ))}
      </div>
    </div>
  )
}

/* ---- Touchpoint Row ---- */
function TouchpointRow({
  tp,
  expanded,
  onToggle,
  vars,
  showPreview,
}: {
  tp: Touchpoint
  expanded: boolean
  onToggle: () => void
  vars: Record<string, string>
  showPreview: boolean
}) {
  const hasTemplate = tp.template != null
  const tplRaw =
    EMAIL_TEMPLATES[tp.template ?? ''] ??
    SMS_TEMPLATES[tp.template ?? ''] ??
    CALL_TEMPLATES[tp.template ?? ''] ??
    null

  return (
    <div className="relative pl-8">
      {/* Timeline line */}
      <div className="absolute left-3 top-0 bottom-0 w-px bg-[#222]" />
      {/* Dot */}
      <div className="absolute left-[7px] top-3 w-3 h-3 rounded-full bg-[#222] ring-2 ring-[#0a0a0a] z-10" />

      <button
        onClick={onToggle}
        className="w-full text-left ob-glass rounded-lg p-3 mb-2 hover:border-[#333] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-base">{CHANNEL_ICONS[tp.channel]}</span>
          <div className="flex-1 min-w-0">
            <span className="text-sm text-[#e5e5e5]">{tp.label}</span>
            <span className="text-xs text-[#555] ml-2">{CHANNEL_LABELS[tp.channel]}</span>
          </div>
          {tp.nepqType && (
            <Badge tone={NEPQ_TONES[tp.nepqType]}>{tp.nepqType}</Badge>
          )}
          {hasTemplate && (
            <span className="text-[10px] text-[#555]">{expanded ? '\u25B2' : '\u25BC'}</span>
          )}
        </div>
      </button>

      {expanded && tplRaw && (
        <div className="ml-6 mb-3">
          {tp.channel === 'branded_email' || tp.channel === 'email' ? (
            <div className="ob-glass rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-[#1e1e1e]">
                <span className="text-xs text-[#888]">Email Preview</span>
                <Badge tone="gray">{showPreview ? 'Preview' : 'Variables'}</Badge>
              </div>
              <div className="p-4 bg-[#0d0d0d] text-sm">
                {showPreview ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: interpolate(tplRaw, vars) }}
                  />
                ) : (
                  <pre className="text-xs text-[#888] whitespace-pre-wrap leading-relaxed">
                    {highlightVars(tplRaw)}
                  </pre>
                )}
              </div>
            </div>
          ) : (
            <div className="ob-glass rounded-lg p-4">
              <p className="text-sm text-[#e5e5e5] leading-relaxed">
                {showPreview
                  ? interpolate(tplRaw, vars)
                  : highlightVars(tplRaw)}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ---- Detail View ---- */
function PlaybookDetail({
  pb,
  onBack,
}: {
  pb: Playbook
  onBack: () => void
}) {
  const [industry, setIndustry] = useState<Industry>('roofing')
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)
  const [showPreview, setShowPreview] = useState(true)
  const [editing, setEditing] = useState(false)
  const [varValues, setVarValues] = useState<Record<string, string>>({
    first_name: 'Sarah',
    last_name: 'Johnson',
    company: 'ABC Roofing',
    industry: 'roofing',
    phone: '(555) 123-4567',
    email: 'sarah@abcroofing.com',
    pain_point: INDUSTRY_PAIN['roofing'],
    competitor: 'XYZ Roofing',
    roi_number: '3,200',
  })

  const vars = useMemo(() => ({
    ...varValues,
    industry,
    pain_point: INDUSTRY_PAIN[industry] ?? varValues.pain_point,
  }), [varValues, industry])

  function handleIndustryChange(ind: Industry) {
    setIndustry(ind)
    setVarValues(v => ({
      ...v,
      industry: ind,
      pain_point: INDUSTRY_PAIN[ind],
    }))
  }

  // Group touchpoints by day
  const dayGroups = useMemo(() => {
    const map = new Map<number, { idx: number; tp: Touchpoint }[]>()
    pb.touchpoints.forEach((tp, idx) => {
      if (!map.has(tp.day)) map.set(tp.day, [])
      map.get(tp.day)!.push({ idx, tp })
    })
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [pb])

  const isDetailed = pb.id === '20k'

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="text-sm text-[#888] hover:text-[#e5e5e5] transition-colors flex items-center gap-1"
        >
          <span>\u2190</span> Back
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold ob-gradient-text">{pb.name}</h1>
          <p className="text-sm text-[#888]">
            {pb.framework} Framework &middot; {pb.duration} &middot; {pb.touchpoints.length} touchpoints
          </p>
        </div>
        <div>
          <select
            value={industry}
            onChange={e => handleIndustryChange(e.target.value as Industry)}
            className="bg-[#111] border border-[#1e1e1e] rounded-md px-3 py-2 text-sm text-[#e5e5e5] outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            {INDUSTRIES.map(ind => (
              <option key={ind} value={ind}>{ind.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Phase bar */}
      <div className="ob-glass rounded-xl p-4 mb-6">
        <p className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Phases</p>
        <PhaseTimeline phases={pb.phases} />
      </div>

      <div className="flex gap-6">
        {/* Timeline column */}
        <div className={editing || expandedIdx !== null ? 'w-[60%]' : 'w-full'}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-[#888] uppercase tracking-wider">Touchpoint Timeline</p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="text-xs"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? 'Show Variables' : 'Show Preview'}
              </Button>
              <Button
                variant="secondary"
                className="text-xs"
                onClick={() => setEditing(!editing)}
              >
                {editing ? 'Close Editor' : 'Edit Variables'}
              </Button>
            </div>
          </div>

          {isDetailed ? (
            /* Full vertical timeline for 20K */
            <div className="space-y-0">
              {dayGroups.map(([day, items]) => (
                <div key={day}>
                  <div className="flex items-center gap-2 mb-2 mt-4 first:mt-0">
                    <Badge tone="blue">Day {day}</Badge>
                    <div className="flex-1 h-px bg-[#1e1e1e]" />
                  </div>
                  {items.map(({ idx, tp }) => (
                    <TouchpointRow
                      key={idx}
                      tp={tp}
                      expanded={expandedIdx === idx}
                      onToggle={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                      vars={vars}
                      showPreview={showPreview}
                    />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            /* Simplified phase blocks for other playbooks */
            <div className="space-y-4">
              {pb.phases.map((phase, pi) => {
                const phaseStart = Math.floor((pi / pb.phases.length) * pb.touchpoints.length)
                const phaseEnd = Math.floor(((pi + 1) / pb.phases.length) * pb.touchpoints.length)
                const phaseTouchpoints = pb.touchpoints.slice(phaseStart, phaseEnd)
                const channels = [...new Set(phaseTouchpoints.map(t => t.channel))]

                return (
                  <div key={phase} className="ob-glass rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Badge tone="blue">Phase {pi + 1}</Badge>
                        <span className="text-sm font-semibold text-[#e5e5e5]">{phase}</span>
                      </div>
                      <span className="text-xs text-[#555]">{phaseTouchpoints.length} touchpoints</span>
                    </div>
                    <ChannelChips channels={channels} />
                    <div className="mt-3 space-y-1">
                      {phaseTouchpoints.map((tp, ti) => (
                        <div key={ti} className="flex items-center gap-2 text-xs text-[#888] py-1">
                          <span>{CHANNEL_ICONS[tp.channel]}</span>
                          <span>Day {tp.day}</span>
                          <span className="text-[#555]">&middot;</span>
                          <span className="text-[#e5e5e5]">{tp.label}</span>
                          {tp.nepqType && <Badge tone={NEPQ_TONES[tp.nepqType]}>{tp.nepqType}</Badge>}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right panel — variable editor */}
        {editing && (
          <div className="w-[40%]">
            <div className="ob-glass rounded-xl p-5 sticky top-6">
              <p className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-4">Template Variables</p>
              <div className="space-y-3">
                {[
                  { key: 'first_name', label: 'First Name' },
                  { key: 'last_name', label: 'Last Name' },
                  { key: 'company', label: 'Company' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'email', label: 'Email' },
                  { key: 'competitor', label: 'Competitor' },
                  { key: 'roi_number', label: 'ROI Number' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="text-xs text-[#555] block mb-1">{'{{' + f.key + '}}'}</label>
                    <Input
                      value={varValues[f.key] ?? ''}
                      onChange={e => setVarValues(v => ({ ...v, [f.key]: e.target.value }))}
                      placeholder={f.label}
                    />
                  </div>
                ))}
                <div>
                  <label className="text-xs text-[#555] block mb-1">{'{{industry}}'}</label>
                  <Input value={industry} disabled className="opacity-60" />
                  <span className="text-[10px] text-[#555]">Auto-fills from dropdown</span>
                </div>
                <div>
                  <label className="text-xs text-[#555] block mb-1">{'{{pain_point}}'}</label>
                  <Textarea
                    rows={2}
                    value={varValues.pain_point}
                    onChange={e => setVarValues(v => ({ ...v, pain_point: e.target.value }))}
                    placeholder="Pain point"
                  />
                  <span className="text-[10px] text-[#555]">Auto-fills from industry</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right panel — email preview (when touchpoint expanded but not editing) */}
        {!editing && expandedIdx !== null && (() => {
          const tp = pb.touchpoints[expandedIdx]
          const tplRaw = EMAIL_TEMPLATES[tp?.template ?? '']
          if (!tplRaw || (tp.channel !== 'email' && tp.channel !== 'branded_email')) return null
          return (
            <div className="w-[40%]">
              <div className="ob-glass rounded-xl overflow-hidden sticky top-6">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e1e]">
                  <span className="text-sm font-semibold text-[#e5e5e5]">Email Preview</span>
                  <div className="flex gap-2">
                    <Button variant="secondary" className="text-xs" onClick={() => setShowPreview(!showPreview)}>
                      {showPreview ? 'Show Variables' : 'Show Preview'}
                    </Button>
                    <Button variant="secondary" className="text-xs" onClick={() => setEditing(true)}>
                      Edit Template
                    </Button>
                  </div>
                </div>
                <div className="p-4 bg-[#0d0d0d]">
                  {showPreview ? (
                    <div dangerouslySetInnerHTML={{ __html: interpolate(tplRaw, vars) }} />
                  ) : (
                    <pre className="text-xs text-[#888] whitespace-pre-wrap leading-relaxed">
                      {highlightVars(tplRaw)}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )
        })()}
      </div>
    </div>
  )
}

/* ---- Launch Wizard ---- */
function LaunchWizard({ pb, onBack }: { pb: Playbook; onBack: () => void }) {
  const [step, setStep] = useState(0)
  const [source, setSource] = useState<'csv' | 'crm' | 'manual'>('crm')
  const [industry, setIndustry] = useState<Industry>('roofing')
  const [revenueGoal, setRevenueGoal] = useState(pb.revenue.replace(/[^0-9]/g, ''))
  const [dealValue, setDealValue] = useState('2500')
  const [startDate, setStartDate] = useState('')
  const [launching, setLaunching] = useState(false)

  const steps = ['Lead Source', 'Configure', 'Review']
  const dealsNeeded = Math.ceil(Number(revenueGoal) / Number(dealValue || 1))

  async function handleLaunch() {
    setLaunching(true)
    try {
      await fetch(`/api/playbooks/${pb.id}/launch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, industry, revenueGoal, dealValue, startDate }),
      })
    } catch {
      // silent
    }
    setLaunching(false)
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-sm text-[#888] hover:text-[#e5e5e5] transition-colors flex items-center gap-1">
          <span>\u2190</span> Back
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold ob-gradient-text">Launch {pb.name}</h1>
          <p className="text-sm text-[#888]">{pb.framework} Framework &middot; {pb.duration}</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-0 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                i <= step ? 'ob-gradient-bg text-white' : 'bg-[#222] text-[#555]'
              }`}>
                {i + 1}
              </div>
              <span className={`text-sm ${i <= step ? 'text-[#e5e5e5]' : 'text-[#555]'}`}>{s}</span>
            </div>
            {i < steps.length - 1 && <div className="w-16 h-px bg-[#222] mx-3" />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="ob-glass rounded-xl p-6 mb-6">
        {step === 0 && (
          <div>
            <p className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-4">Select Lead Source</p>
            <div className="grid grid-cols-3 gap-4">
              {([
                { id: 'csv' as const, label: 'CSV Upload', desc: 'Upload a spreadsheet of leads', icon: '\uD83D\uDCC1' },
                { id: 'crm' as const, label: 'CRM Filter', desc: 'Select leads from your pipeline', icon: '\u25C8' },
                { id: 'manual' as const, label: 'Manual Entry', desc: 'Add leads one by one', icon: '\u270F\uFE0F' },
              ]).map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setSource(opt.id)}
                  className={`ob-glass rounded-xl p-5 text-left transition-all ${
                    source === opt.id ? 'ob-glow border-blue-500/40' : 'hover:border-[#333]'
                  }`}
                >
                  <div className="text-2xl mb-2">{opt.icon}</div>
                  <div className="text-sm font-semibold text-[#e5e5e5]">{opt.label}</div>
                  <div className="text-xs text-[#555] mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
            {source === 'csv' && (
              <div className="mt-4 ob-glass rounded-lg p-4 border-dashed border-[#333] text-center">
                <p className="text-sm text-[#555]">Drag & drop CSV file here, or click to browse</p>
                <p className="text-[10px] text-[#444] mt-1">Supports .csv and .xlsx files</p>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div>
            <p className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-4">Campaign Configuration</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#555] block mb-1">Industry</label>
                <select
                  value={industry}
                  onChange={e => setIndustry(e.target.value as Industry)}
                  className="w-full bg-[#111] border border-[#1e1e1e] rounded-md px-3 py-2 text-sm text-[#e5e5e5] outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  {INDUSTRIES.map(ind => (
                    <option key={ind} value={ind}>{ind.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[#555] block mb-1">Revenue Goal ($)</label>
                <Input value={revenueGoal} onChange={e => setRevenueGoal(e.target.value)} placeholder="10000" />
              </div>
              <div>
                <label className="text-xs text-[#555] block mb-1">Average Deal Value ($)</label>
                <Input value={dealValue} onChange={e => setDealValue(e.target.value)} placeholder="2500" />
              </div>
              <div>
                <label className="text-xs text-[#555] block mb-1">Start Date</label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-4">Campaign Summary</p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Playbook', value: pb.name },
                { label: 'Duration', value: pb.duration },
                { label: 'Touchpoints', value: String(pb.touchpoints.length) },
                { label: 'Channels', value: String(pb.channels.length) },
              ].map(s => (
                <div key={s.label} className="ob-glass rounded-lg p-4 text-center">
                  <div className="text-lg font-bold text-[#e5e5e5]">{s.value}</div>
                  <div className="text-[10px] text-[#555] uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="ob-glass rounded-lg p-4">
                <p className="text-xs text-[#555] mb-1">Industry</p>
                <p className="text-sm text-[#e5e5e5]">{industry.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</p>
              </div>
              <div className="ob-glass rounded-lg p-4">
                <p className="text-xs text-[#555] mb-1">Lead Source</p>
                <p className="text-sm text-[#e5e5e5]">{source === 'csv' ? 'CSV Upload' : source === 'crm' ? 'CRM Filter' : 'Manual Entry'}</p>
              </div>
              <div className="ob-glass rounded-lg p-4">
                <p className="text-xs text-[#555] mb-1">Revenue Goal</p>
                <p className="text-sm text-[#e5e5e5]">${Number(revenueGoal).toLocaleString()}</p>
              </div>
              <div className="ob-glass rounded-lg p-4">
                <p className="text-xs text-[#555] mb-1">Deals Needed</p>
                <p className="text-sm text-[#e5e5e5]">{dealsNeeded} @ ${Number(dealValue).toLocaleString()}/deal</p>
              </div>
            </div>

            <div className="ob-glass rounded-lg p-4 mb-4">
              <p className="text-xs text-[#555] mb-2">Estimated Timeline</p>
              <div className="flex items-center gap-2">
                <Badge tone="blue">{startDate || 'TBD'}</Badge>
                <span className="text-[#555]">\u2192</span>
                <Badge tone="green">
                  {startDate
                    ? new Date(new Date(startDate).getTime() + pb.durationDays * 86400000).toISOString().split('T')[0]
                    : `+${pb.durationDays} days`}
                </Badge>
              </div>
            </div>

            <div className="ob-glass rounded-lg p-4">
              <p className="text-xs text-[#555] mb-2">Projected Revenue</p>
              <p className="text-xl font-bold ob-gradient-text">${Number(revenueGoal).toLocaleString()}</p>
              <p className="text-[10px] text-[#555] mt-1">Based on {pb.framework} framework conversion rates</p>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="secondary" onClick={() => step > 0 ? setStep(step - 1) : onBack()}>
          {step > 0 ? '\u2190 Previous' : '\u2190 Cancel'}
        </Button>
        {step < 2 ? (
          <Button onClick={() => setStep(step + 1)}>Next \u2192</Button>
        ) : (
          <Button
            className="bg-gradient-to-r from-green-600 to-emerald-500 hover:opacity-90 px-6"
            onClick={handleLaunch}
            disabled={launching}
          >
            {launching ? 'Launching...' : 'Launch Campaign \uD83D\uDE80'}
          </Button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  MAIN PAGE                                                          */
/* ------------------------------------------------------------------ */

type View = { type: 'grid' } | { type: 'detail'; id: string } | { type: 'launch'; id: string }

export default function PlaybooksPage() {
  const [view, setView] = useState<View>({ type: 'grid' })

  const selectedPb = view.type !== 'grid'
    ? PLAYBOOKS.find(p => p.id === view.id) ?? PLAYBOOKS[0]
    : null

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {view.type === 'grid' && (
        <PlaybookGrid
          onSelect={id => setView({ type: 'detail', id })}
          onLaunch={id => setView({ type: 'launch', id })}
        />
      )}

      {view.type === 'detail' && selectedPb && (
        <PlaybookDetail
          pb={selectedPb}
          onBack={() => setView({ type: 'grid' })}
        />
      )}

      {view.type === 'launch' && selectedPb && (
        <LaunchWizard
          pb={selectedPb}
          onBack={() => setView({ type: 'grid' })}
        />
      )}
    </div>
  )
}
