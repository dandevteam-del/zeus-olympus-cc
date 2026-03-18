'use client'

import { useEffect, useState } from 'react'
import { Badge, A } from '@/components/ui'

export default function JobsPage() {
  const [jobs, setJobs] = useState<any[]>([])

  async function refresh() {
    const res = await fetch('/api/jobs')
    const json = await res.json()
    if (res.ok) setJobs(json.jobs)
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 3000)
    return () => clearInterval(t)
  }, [])

  return (
    <div>
      <h1 className="text-xl font-semibold">Jobs</h1>
      <p className="text-sm text-gray-600">Ingest job history.</p>

      <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="p-3">Skill</th>
              <th className="p-3">Version</th>
              <th className="p-3">Status</th>
              <th className="p-3">When</th>
              <th className="p-3">Error</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map(j => (
              <tr key={j.id} className="border-t border-gray-100 align-top">
                <td className="p-3">{j.skill?.name ? <A href={`/skills/${j.skillId}`}>{j.skill.name}</A> : '--'}</td>
                <td className="p-3">{j.skillVersion?.versionNumber ?? '--'}</td>
                <td className="p-3">
                  <Badge tone={j.status === 'SUCCEEDED' ? 'green' : j.status === 'FAILED' ? 'red' : j.status === 'RUNNING' ? 'blue' : 'yellow'}>{j.status}</Badge>
                </td>
                <td className="p-3 text-xs text-gray-600">{new Date(j.createdAt).toISOString()}</td>
                <td className="p-3 text-xs text-red-700">{j.errorText ?? ''}</td>
              </tr>
            ))}
            {jobs.length === 0 ? <tr><td colSpan={5} className="p-6 text-gray-600">No jobs yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}
