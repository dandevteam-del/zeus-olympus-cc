'use client'

import { useState } from 'react'
import { Button, Input, Textarea } from '@/components/ui'

export default function NewSkillPage() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [zip, setZip] = useState<File | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div>
      <h1 className="text-xl font-semibold">Upload Skill</h1>
      <p className="text-sm text-gray-600">Friendly upload form. Ingestion runs async.</p>

      <div className="mt-4 max-w-2xl space-y-4 rounded-lg border border-gray-200 bg-white p-4">
        <div>
          <label className="text-sm text-gray-700">Skill Name</label>
          <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. weather" />
        </div>
        <div>
          <label className="text-sm text-gray-700">Description</label>
          <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} />
        </div>
        <div>
          <label className="text-sm text-gray-700">Skill Package (.zip)</label>
          <Input type="file" accept=".zip" onChange={e => setZip(e.target.files?.[0] ?? null)} />
        </div>

        {msg ? <div className="text-sm text-gray-700">{msg}</div> : null}

        <Button
          disabled={loading}
          onClick={async () => {
            setLoading(true)
            setMsg(null)
            try {
              if (!name.trim()) throw new Error('Name required')
              if (!description.trim()) throw new Error('Description required')
              if (!zip) throw new Error('ZIP required')

              const fd = new FormData()
              fd.append('name', name)
              fd.append('description', description)
              fd.append('zip', zip)

              const res = await fetch('/api/skills', { method: 'POST', body: fd })
              const json = await res.json()
              if (!res.ok) throw new Error(json.error || 'Upload failed')

              setMsg('Uploaded. Ingestion queued. Redirecting...')
              window.location.href = `/skills/${json.skillId}`
            } catch (e: any) {
              setMsg(e?.message ?? 'Error')
            } finally {
              setLoading(false)
            }
          }}
        >
          {loading ? 'Uploading...' : 'Upload & Ingest'}
        </Button>
      </div>
    </div>
  )
}
