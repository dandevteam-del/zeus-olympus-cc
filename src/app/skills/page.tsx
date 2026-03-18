'use client'

import { useEffect, useState } from 'react'
import { Badge, A } from '@/components/ui'

export default function SkillsPage() {
  const [skills, setSkills] = useState<any[]>([])
  const [q, setQ] = useState('')

  async function refresh() {
    const res = await fetch('/api/skills')
    const json = await res.json()
    if (res.ok) setSkills(json.skills)
  }

  useEffect(() => {
    refresh()
  }, [])

  const filtered = skills.filter(s => s.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Skills</h1>
          <p className="text-sm text-gray-600">Upload, version, and ingest skill packages.</p>
        </div>
        <A href="/skills/new">Upload New Skill</A>
      </div>

      <div className="mt-4 flex gap-2">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" className="w-80 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" />
        <button onClick={refresh} className="rounded-md bg-gray-900 px-3 py-2 text-sm text-white">Refresh</button>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Status</th>
              <th className="p-3">Current</th>
              <th className="p-3">Last Updated</th>
              <th className="p-3">Last Uploaded By</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.id} className="border-t border-gray-100">
                <td className="p-3"><A href={`/skills/${s.id}`}>{s.name}</A></td>
                <td className="p-3"><Badge tone={s.status === 'ACTIVE' ? 'green' : s.status === 'DRAFT' ? 'yellow' : 'gray'}>{s.status}</Badge></td>
                <td className="p-3">{s.currentVersionNumber ?? '--'}</td>
                <td className="p-3 text-xs text-gray-600">{new Date(s.updatedAt).toISOString()}</td>
                <td className="p-3">{s.lastUploadedBy ?? '--'}</td>
              </tr>
            ))}
            {filtered.length === 0 ? <tr><td colSpan={5} className="p-6 text-gray-600">No skills.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}
