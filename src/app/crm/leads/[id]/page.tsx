'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

type ActivityItem = {
  timestamp?: string
  event?: string
  type?: string
  label?: string
  created_at?: string
}

type Note = string | { content?: string; text?: string; body?: string }

type LeadDetail = {
  id: string
  firstName: string
  lastName?: string
  email?: string
  phone?: string
  company?: string
  title?: string
  industry?: string
  stage: string
  source: string
  campaign_name?: string
  created_at: string
  last_contacted?: string
  replied_at?: string
  activity?: ActivityItem[]
  notes?: Note[]
}

const STAGE_BADGE: Record<string, string> = {
  new: 'bg-[#333] text-[#aaa]',
  contacted: 'bg-blue-900/40 text-blue-400',
  replied: 'bg-indigo-900/40 text-indigo-400',
  interested: 'bg-violet-900/40 text-violet-400',
  demo_booked: 'bg-orange-900/40 text-orange-400',
  closed_won: 'bg-green-900/40 text-green-400',
  closed_lost: 'bg-red-900/40 text-red-400',
  dnc: 'bg-[#222] text-[#555]',
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs text-[#555] uppercase tracking-wide mb-0.5">{label}</dt>
      <dd className="text-sm text-[#e5e5e5]">{value || <span className="text-[#444]">—</span>}</dd>
    </div>
  )
}

function noteText(note: Note): string {
  if (typeof note === 'string') return note
  return note.content || note.text || note.body || ''
}

function activityLabel(item: ActivityItem): string {
  return item.event || item.label || item.type || 'Event'
}

function activityTime(item: ActivityItem): string {
  const ts = item.timestamp || item.created_at
  if (!ts) return ''
  try {
    return new Date(ts).toLocaleString()
  } catch {
    return ts
  }
}

export default function LeadDetailPage() {
  const params = useParams()
  const id = params?.id as string

  const [lead, setLead] = useState<LeadDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    fetch(`/api/crm/leads/${id}`)
      .then(async res => {
        const data = await res.json()
        if (!res.ok || data.success === false) {
          setNotFound(true)
        } else {
          const lead = data.lead || data
          setLead(lead)
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-[#555]">
        Loading lead...
      </div>
    )
  }

  if (notFound || !lead) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-[#888] text-sm">Lead not found.</p>
        <Link href="/crm/leads" className="text-blue-400 text-sm hover:underline">
          ← Back to Leads
        </Link>
      </div>
    )
  }

  const stageBadge = STAGE_BADGE[lead.stage] || 'bg-[#222] text-[#888]'
  const activity = Array.isArray(lead.activity) ? lead.activity : []
  const notes = Array.isArray(lead.notes) ? lead.notes : []

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back link */}
      <Link href="/crm/leads" className="inline-flex items-center gap-1.5 text-sm text-[#888] hover:text-[#e5e5e5] transition-colors">
        ← Back to Leads
      </Link>

      {/* Header */}
      <div className="flex items-start gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#e5e5e5]">
            {lead.firstName} {lead.lastName || ''}
          </h1>
          {lead.title && <p className="text-sm text-[#888] mt-0.5">{lead.title}</p>}
        </div>
        <span className={`ml-auto px-3 py-1 text-xs rounded-full font-medium ${stageBadge} capitalize`}>
          {lead.stage.replace('_', ' ')}
        </span>
      </div>

      {/* Contact info grid */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Contact Information</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email" value={lead.email} />
          <Field label="Phone" value={lead.phone} />
          <Field label="Company" value={lead.company} />
          <Field label="Title" value={lead.title} />
          <Field label="Industry" value={lead.industry} />
          <Field label="Source" value={lead.source} />
          <Field label="Campaign" value={lead.campaign_name} />
          <Field label="Stage" value={lead.stage?.replace('_', ' ')} />
          <Field
            label="Created"
            value={lead.created_at ? new Date(lead.created_at).toLocaleString() : undefined}
          />
          <Field
            label="Last Contacted"
            value={lead.last_contacted ? new Date(lead.last_contacted).toLocaleString() : undefined}
          />
        </dl>
      </div>

      {/* Activity log */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Activity Log</h2>
        {activity.length === 0 ? (
          <p className="text-sm text-[#444]">No activity recorded.</p>
        ) : (
          <ol className="space-y-3">
            {activity.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-[#e5e5e5] capitalize">{activityLabel(item)}</p>
                  {activityTime(item) && (
                    <p className="text-xs text-[#555] mt-0.5">{activityTime(item)}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Notes */}
      <div className="ob-glass rounded-xl p-6">
        <h2 className="text-xs text-[#555] uppercase tracking-widest mb-4">Notes</h2>
        {notes.length === 0 ? (
          <p className="text-sm text-[#444]">No notes.</p>
        ) : (
          <ul className="space-y-2">
            {notes.map((note, i) => (
              <li key={i} className="text-sm text-[#e5e5e5] border-l-2 border-[#2a2a2a] pl-3">
                {noteText(note)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
