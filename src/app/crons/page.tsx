'use client'

import { useEffect, useState } from 'react'
import { Badge, Button } from '@/components/ui'

interface CronJob {
  id: string
  name?: string
  schedule: string
  enabled: boolean
  runCount: number
  lastRun?: string
  nextRun?: string
  command?: string
}

interface ResearchDept {
  department: string
  log_updated: string | null
  log_size_kb: number
  log_tail: string
  has_report: boolean
  report_preview: string | null
  gaps: any
}

interface DominationState {
  currentWeek: number
  currentTarget: string
  currentNiche: string
  cyclesCompleted: number
  lastRun: string
  allTargets: string[]
  rotationSchedule: Array<{
    name: string
    niche: string
    active: boolean
    nextWeek: number
  }>
}

interface CronsData {
  crons: CronJob[]
  research: ResearchDept[]
  learnings: {
    latest_summary: any
    recent: any[]
  }
  research_state: any
  domination_state: DominationState | null
  morning_report: string | null
  timestamp: string
}

function timeAgo(iso: string | null): string {
  if (!iso) return 'never'
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function deptLabel(dept: string): string {
  const labels: Record<string, string> = {
    cfa: 'CFA (Financial Analysis)',
    cfo: 'CFO (Financial Operations)',
    cto: 'CTO (Technology)',
    'cyber-security': 'Cybersecurity',
    marketing: 'Marketing',
    sales: 'Sales',
    tech: 'Tech Research',
    cpa: 'CPA (Accounting)',
    ceo: 'CEO (Executive Strategy)',
    coo: 'COO (Operations)',
    'customer-service': 'Customer Service',
    hr: 'HR (Human Resources)',
    'legal-council': 'Legal Council (AI Law Firm)',
  }
  return labels[dept] || dept.toUpperCase()
}

export default function CronsPage() {
  const [data, setData] = useState<CronsData | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [expandedDept, setExpandedDept] = useState<string | null>(null)
  const [expandedReport, setExpandedReport] = useState<string | null>(null)
  const [tab, setTab] = useState<'crons' | 'research' | 'learnings' | 'domination'>('research')

  async function refresh() {
    setErr(null)
    try {
      const res = await fetch('/api/crons')
      const json = await res.json()
      if (!res.ok) { setErr(json.error || 'Failed to load'); return }
      setData(json)
    } catch (e: any) {
      setErr(e.message)
    }
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 10000)
    return () => clearInterval(t)
  }, [])

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Crons & Research</h1>
          <p className="text-sm text-gray-600">Scheduled jobs, research departments, and learnings.</p>
        </div>
        <Button variant="secondary" onClick={refresh}>Refresh</Button>
      </div>

      {err && <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div>}

      {/* Tab switcher */}
      <div className="mt-4 flex gap-1 rounded-lg bg-gray-100 p-1">
        {(['research', 'domination', 'crons', 'learnings'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            {t === 'research' ? 'Research (13 Depts)' : t === 'domination' ? 'Industry Domination' : t === 'crons' ? 'Cron Jobs' : 'Learnings'}
          </button>
        ))}
      </div>

      {/* Research State Summary */}
      {data?.research_state && tab === 'research' && (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="text-xs text-gray-500">Links Audited</div>
            <div className="text-lg font-semibold">{data.research_state.linksAudited ?? 0}</div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="text-xs text-gray-500">Models Extracted</div>
            <div className="text-lg font-semibold">{data.research_state.businessModelsExtracted ?? 0}</div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="text-xs text-gray-500">Skills Created</div>
            <div className="text-lg font-semibold">{data.research_state.skillsCreated ?? 0}</div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="text-xs text-gray-500">Departments Active</div>
            <div className="text-lg font-semibold">{data.research.filter(r => r.log_updated).length}/{data.research.length}</div>
          </div>
        </div>
      )}

      {/* Morning Report */}
      {data?.morning_report && tab === 'research' && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="text-sm font-semibold text-blue-900">Morning Report</div>
          <pre className="mt-2 whitespace-pre-wrap text-xs text-blue-800">{data.morning_report}</pre>
        </div>
      )}

      {/* ─── RESEARCH TAB ─── */}
      {tab === 'research' && data && (
        <div className="mt-4 space-y-3">
          {data.research.map(dept => (
            <div key={dept.department} className="rounded-lg border border-gray-200 bg-white">
              <div
                className="flex cursor-pointer items-center justify-between p-4 hover:bg-gray-50"
                onClick={() => setExpandedDept(expandedDept === dept.department ? null : dept.department)}
              >
                <div className="flex items-center gap-3">
                  <Badge tone={dept.log_updated ? 'green' : 'red'}>
                    {dept.log_updated ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                  <div>
                    <div className="text-sm font-semibold">{deptLabel(dept.department)}</div>
                    <div className="text-xs text-gray-500">
                      {dept.log_updated ? `Last run: ${timeAgo(dept.log_updated)}` : 'No activity'} | Log: {dept.log_size_kb} KB
                      {dept.gaps && Array.isArray(dept.gaps) ? ` | ${dept.gaps.length} gaps` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {dept.has_report && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setExpandedReport(expandedReport === dept.department ? null : dept.department) }}
                      className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-200"
                    >
                      View Report
                    </button>
                  )}
                  <span className="text-gray-400">{expandedDept === dept.department ? '\u25B2' : '\u25BC'}</span>
                </div>
              </div>

              {/* Log tail */}
              {expandedDept === dept.department && dept.log_tail && (
                <div className="border-t border-gray-100 bg-gray-50 p-4">
                  <div className="text-xs font-semibold text-gray-600">Recent Log Output</div>
                  <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap font-mono text-xs text-gray-700">{dept.log_tail}</pre>
                </div>
              )}

              {/* Report preview */}
              {expandedReport === dept.department && dept.report_preview && (
                <div className="border-t border-gray-100 bg-white p-4">
                  <div className="text-xs font-semibold text-gray-600">Latest Research Report</div>
                  <div className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs text-gray-800">{dept.report_preview}</div>
                </div>
              )}

              {/* Gaps */}
              {expandedDept === dept.department && dept.gaps && Array.isArray(dept.gaps) && dept.gaps.length > 0 && (
                <div className="border-t border-gray-100 bg-yellow-50 p-4">
                  <div className="text-xs font-semibold text-yellow-800">Research Gaps</div>
                  <ul className="mt-2 space-y-1">
                    {dept.gaps.slice(0, 10).map((gap: any, i: number) => (
                      <li key={i} className="text-xs text-yellow-700">
                        {typeof gap === 'string' ? gap : JSON.stringify(gap)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ─── CRONS TAB ─── */}
      {tab === 'crons' && data && (
        <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="p-3">Job ID</th>
                <th className="p-3">Schedule</th>
                <th className="p-3">Status</th>
                <th className="p-3">Runs</th>
                <th className="p-3">Next Run</th>
                <th className="p-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(data.crons) ? data.crons : []).map((job: any, i: number) => (
                <tr key={job.id || i} className="border-t border-gray-100">
                  <td className="p-3 font-mono text-xs">{job.id || job.name || `job-${i}`}</td>
                  <td className="p-3 font-mono text-xs">{job.schedule || job.cron || '--'}</td>
                  <td className="p-3">
                    <Badge tone={job.enabled ? 'green' : 'yellow'}>
                      {job.enabled ? 'ENABLED' : 'INTERVAL'}
                    </Badge>
                  </td>
                  <td className="p-3">{job.runCount ?? 0}</td>
                  <td className="p-3 text-xs text-gray-500">{job.nextRun ? timeAgo(job.nextRun) : '--'}</td>
                  <td className="p-3 text-xs text-gray-500">
                    {!job.enabled && 'Running via setInterval (CronManager entry for monitoring only)'}
                  </td>
                </tr>
              ))}
              {(!data.crons || data.crons.length === 0) && (
                <tr><td colSpan={6} className="p-6 text-center text-gray-500">No cron jobs found in config.</td></tr>
              )}
            </tbody>
          </table>
          <div className="border-t border-gray-100 bg-gray-50 p-3 text-xs text-gray-500">
            All crons are intentionally disabled in CronManager and run via direct setInterval() for architectural reasons. See learning-cron.ts for details.
          </div>
        </div>
      )}

      {/* ─── DOMINATION TAB ─── */}
      {tab === 'domination' && data && (
        <div className="mt-4 space-y-4">
          {data.domination_state ? (
            <>
              {/* Current Target */}
              <div className="rounded-lg border-2 border-purple-300 bg-purple-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-purple-600">CURRENT DOMINATION TARGET</div>
                    <div className="mt-1 text-lg font-bold text-purple-900">{data.domination_state.currentTarget}</div>
                    <div className="text-sm text-purple-700">{data.domination_state.currentNiche}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-purple-600">Week {data.domination_state.currentWeek}</div>
                    <div className="text-xs text-purple-600">{data.domination_state.cyclesCompleted} cycles completed</div>
                    <div className="text-xs text-purple-500">Last: {timeAgo(data.domination_state.lastRun)}</div>
                  </div>
                </div>
              </div>

              {/* Rotation Schedule */}
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="text-sm font-semibold">Weekly Rotation Schedule</div>
                <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
                  {data.domination_state.rotationSchedule.map(item => (
                    <div
                      key={item.name}
                      className={`rounded-lg border p-3 ${item.active ? 'border-purple-300 bg-purple-50' : 'border-gray-200 bg-gray-50'}`}
                    >
                      <div className={`text-xs font-bold ${item.active ? 'text-purple-700' : 'text-gray-700'}`}>{item.name}</div>
                      <div className="text-xs text-gray-500">{item.niche}</div>
                      {item.active && <Badge tone="green">ACTIVE</Badge>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
              Industry domination cron has not run yet. First cycle will determine the weekly target.
            </div>
          )}
        </div>
      )}

      {/* ─── LEARNINGS TAB ─── */}
      {tab === 'learnings' && data && (
        <div className="mt-4 space-y-4">
          {/* Latest summary */}
          {data.learnings.latest_summary && (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Latest Learning Summary</div>
                <Badge tone="blue">{data.learnings.latest_summary._file || 'report'}</Badge>
              </div>
              <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-gray-700">
                {JSON.stringify(data.learnings.latest_summary, null, 2)}
              </pre>
            </div>
          )}

          {/* Recent learnings */}
          {data.learnings.recent.length > 0 && (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="text-sm font-semibold">Recent Learnings (Today)</div>
              <div className="mt-3 space-y-2">
                {data.learnings.recent.map((learning: any, i: number) => (
                  <div key={i} className="rounded border border-gray-100 bg-gray-50 p-3">
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs text-gray-700">
                      {typeof learning === 'string' ? learning : JSON.stringify(learning, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.learnings.recent.length === 0 && !data.learnings.latest_summary && (
            <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
              No learnings recorded today.
            </div>
          )}
        </div>
      )}

      {/* Last updated */}
      {data && (
        <div className="mt-4 text-right text-xs text-gray-400">
          Last fetched: {new Date(data.timestamp).toLocaleTimeString()}
        </div>
      )}
    </div>
  )
}
