'use client'

import { use as usePromise, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Input, Textarea, A, CopyButton } from '@/components/ui'

type Status = 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'

function jobTone(status: Status) {
  if (status === 'SUCCEEDED') return 'green'
  if (status === 'FAILED') return 'red'
  if (status === 'RUNNING') return 'blue'
  return 'yellow'
}

export default function SkillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: skillId } = usePromise(params)
  const [skill, setSkill] = useState<any>(null)
  const [versions, setVersions] = useState<any[]>([])
  const [notes, setNotes] = useState('')
  const [zip, setZip] = useState<File | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [installMsg, setInstallMsg] = useState<string | null>(null)
  const [lastInstalledKey, setLastInstalledKey] = useState<string | null>(null)

  const currentJob = useMemo(() => skill?.currentVersion?.ingestJobs?.[0] ?? null, [skill])
  const lastInstall = useMemo(() => (skill?.installs ?? [])[0] ?? null, [skill])
  const learned = Boolean(currentJob?.status === 'SUCCEEDED' && lastInstall)
  const restartCmd = 'zeus gateway restart'
  const verifyCmd = 'zeus skills list'

  async function refresh() {
    const s = await fetch(`/api/skills/${skillId}`).then(r => r.json())
    const v = await fetch(`/api/skills/${skillId}/versions`).then(r => r.json())
    setSkill(s.skill)
    setVersions(v.versions)
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 2000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillId])

  if (!skill) return <div>Loading...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{skill.name}</h1>
            {learned ? <Badge tone="green">Learned</Badge> : lastInstall ? <Badge tone="blue">Installed</Badge> : <Badge tone="gray">Not installed</Badge>}
          </div>
          <p className="mt-1 text-sm text-gray-600">{skill.description}</p>
          {lastInstall?.installPath ? (
            <div className="mt-1 text-xs text-gray-600">
              Installed path: <span className="font-mono">{lastInstall.installPath}</span>
            </div>
          ) : null}
        </div>
        <A href="/skills">Back</A>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Current Version</div>
            <Badge tone="gray">v{skill.currentVersion?.versionNumber ?? '--'}</Badge>
          </div>

          {currentJob ? (
            <div className="mt-3">
              <div className="text-sm font-semibold">Ingest status</div>
              <div className="mt-1 flex items-center gap-2">
                <Badge tone={jobTone(currentJob.status)}>{currentJob.status}</Badge>
                {currentJob.errorText ? <div className="text-xs text-red-700">{currentJob.errorText}</div> : null}
              </div>
            </div>
          ) : null}

          <div className="mt-4">
            <div className="text-sm font-semibold">Install to Zeus workspace</div>
            <p className="mt-1 text-xs text-gray-600">Copies the extracted version into your workspace <span className="font-mono">./skills/&lt;skillKey&gt;/</span>. Does not restart the gateway automatically.</p>

            {lastInstall ? (
              <div className="mt-2 text-xs text-gray-700">
                Last installed: <span className="font-mono">{lastInstall.installPath}</span>
              </div>
            ) : null}

            {installMsg ? <div className="mt-2 text-xs text-gray-700">{installMsg}</div> : null}

            <div className="mt-3 rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
              <div className="font-semibold">Gateway reload helper</div>
              <div className="mt-2">
                1) Run: <span className="font-mono">{restartCmd}</span>
              </div>
              <div className="mt-1">
                2) Verify: <span className="font-mono">{verifyCmd}</span>
              </div>
              <div className="mt-2 text-gray-600">
                Note: automatic "discovered by gateway" requires querying the gateway API. We will wire that next.
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                disabled={currentJob?.status !== 'SUCCEEDED'}
                onClick={async () => {
                  setInstallMsg(null)
                  try {
                    const res = await fetch(`/api/skills/${skillId}/install`, { method: 'POST' })
                    const text = await res.text()
                    let json: any = null
                    try {
                      json = text ? JSON.parse(text) : null
                    } catch {
                      json = null
                    }
                    if (!res.ok) throw new Error(json?.error || text || 'Install failed')
                    setLastInstalledKey(json.skillKey)
                    setInstallMsg(`Installed as skillKey "${json.skillKey}" to ${json.installedTo} (archived at ${json.archivedTo}). Next: restart the gateway to load it.`)
                    await refresh()
                  } catch (e: any) {
                    setInstallMsg(e?.message ?? 'Error')
                  }
                }}
              >
                Learn skill (install)
              </Button>

              <CopyButton text={restartCmd} label="Copy restart command" />
              <CopyButton text={verifyCmd} label="Copy verify command" />
            </div>
          </div>

          <div className="mt-4">
            <div className="text-sm font-semibold">Top-level files</div>
            <ul className="mt-2 max-h-64 overflow-auto rounded-md bg-gray-50 p-2 text-xs">
              {(skill.currentVersion?.files ?? [])
                .filter((f: any) => !f.path.includes('/'))
                .slice(0, 100)
                .map((f: any) => (
                  <li key={f.id} className="flex justify-between gap-2">
                    <span className="font-mono">{f.path}</span>
                    <span className="text-gray-600">{Number(f.size)}b</span>
                  </li>
                ))}
              {(skill.currentVersion?.files ?? []).length === 0 ? <li className="text-gray-600">No extracted files yet.</li> : null}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm font-semibold">Upload New Version</div>
          <p className="mt-1 text-xs text-gray-600">Adds a new version + queues ingestion.</p>
          <div className="mt-3 space-y-3">
            <div>
              <label className="text-sm text-gray-700">Change notes (optional)</label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
            </div>
            <div>
              <label className="text-sm text-gray-700">Skill Package (.zip)</label>
              <Input type="file" accept=".zip" onChange={e => setZip(e.target.files?.[0] ?? null)} />
            </div>
            {msg ? <div className="text-sm text-gray-700">{msg}</div> : null}
            <Button
              onClick={async () => {
                setMsg(null)
                try {
                  if (!zip) throw new Error('ZIP required')
                  const fd = new FormData()
                  fd.append('notes', notes)
                  fd.append('zip', zip)
                  const res = await fetch(`/api/skills/${skillId}/versions`, { method: 'POST', body: fd })
                  const json = await res.json()
                  if (!res.ok) throw new Error(json.error || 'Upload failed')
                  setMsg('Uploaded. Ingestion queued.')
                  setNotes('')
                  setZip(null)
                  await refresh()
                } catch (e: any) {
                  setMsg(e?.message ?? 'Error')
                }
              }}
            >
              Upload new version
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="text-sm font-semibold">Version History</div>
        <div className="mt-3 overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-600">
              <tr>
                <th className="p-2">Version</th>
                <th className="p-2">Date</th>
                <th className="p-2">Uploader</th>
                <th className="p-2">Notes</th>
                <th className="p-2">Diff</th>
              </tr>
            </thead>
            <tbody>
              {versions.map(v => (
                <tr key={v.id} className="border-t border-gray-100 align-top">
                  <td className="p-2">v{v.versionNumber}</td>
                  <td className="p-2">{new Date(v.createdAt).toISOString()}</td>
                  <td className="p-2">{v.createdByUser?.email ?? '--'}</td>
                  <td className="p-2">{v.notes ?? '--'}</td>
                  <td className="p-2 text-xs">
                    {v.metadataJson?.diffSummary ? (
                      <div>+{v.metadataJson.diffSummary.added?.length ?? 0} / -{v.metadataJson.diffSummary.removed?.length ?? 0} / ~{v.metadataJson.diffSummary.changed?.length ?? 0}</div>
                    ) : (
                      '--'
                    )}
                  </td>
                </tr>
              ))}
              {versions.length === 0 ? <tr><td colSpan={5} className="p-4 text-gray-600">No versions yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
