'use client'

import { useState, useEffect } from 'react'
import { Button, Input, Textarea, Badge } from '@/components/ui'

type ScriptTemplate = {
  id: string
  name: string
  description: string | null
  flowType: string
  isDefault: boolean
  userId: string | null
  updatedAt: string
}

type PersonaTemplate = {
  id: string
  name: string
  description: string | null
  isDefault: boolean
  config: any
  userId: string | null
  updatedAt: string
}

export default function TemplatesPage() {
  const [scripts, setScripts] = useState<ScriptTemplate[]>([])
  const [personas, setPersonas] = useState<PersonaTemplate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/calling/templates/scripts').then(r => r.json()),
      fetch('/api/calling/templates/personas').then(r => r.json()),
    ])
      .then(([s, p]) => {
        setScripts(s.templates ?? [])
        setPersonas(p.templates ?? [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const createScript = async () => {
    const name = prompt('Script template name:')
    if (!name) return
    const res = await fetch('/api/calling/templates/scripts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: '',
        category: 'custom',
        scriptConfig: {
          flowType: 'custom',
          nodes: [],
          globalDirectives: [],
          endCallPhrases: [],
          maxDurationSeconds: 900,
        },
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setScripts(prev => [d.template, ...prev])
    }
  }

  const createPersona = async () => {
    const name = prompt('Persona template name:')
    if (!name) return
    const res = await fetch('/api/calling/templates/personas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: '',
        category: 'custom',
        personaConfig: {
          name: name,
          companyName: '',
          role: '',
          tone: 'professional',
          pacing: 'moderate',
          traits: [],
          firstMessage: 'Hi {{firstName}}, this is {{agentName}}.',
        },
        voiceConfig: {
          provider: '11labs',
          voiceId: '',
          model: 'eleven_flash_v2_5',
          stability: 0.5,
          similarityBoost: 0.75,
        },
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setPersonas(prev => [d.template, ...prev])
    }
  }

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>

  return (
    <div className="space-y-8">
      {/* Script Templates */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Script Templates</h2>
          <Button onClick={createScript}>+ New Script</Button>
        </div>
        {scripts.length === 0 ? (
          <p className="text-sm text-gray-400">No script templates.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scripts.map(s => (
              <div key={s.id} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-900">{s.name}</h3>
                  <div className="flex gap-1">
                    <Badge tone="blue">{s.flowType}</Badge>
                    {s.isDefault && <Badge tone="gray">Default</Badge>}
                    {!s.userId && <Badge tone="yellow">System</Badge>}
                  </div>
                </div>
                {s.description && <p className="text-xs text-gray-500">{s.description}</p>}
                <p className="text-xs text-gray-400 mt-2">Updated: {new Date(s.updatedAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Persona Templates */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Persona Templates</h2>
          <Button onClick={createPersona}>+ New Persona</Button>
        </div>
        {personas.length === 0 ? (
          <p className="text-sm text-gray-400">No persona templates.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {personas.map(p => (
              <div key={p.id} className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-900">{p.name}</h3>
                  <div className="flex gap-1">
                    {p.isDefault && <Badge tone="gray">Default</Badge>}
                    {!p.userId && <Badge tone="yellow">System</Badge>}
                  </div>
                </div>
                {p.config?.tone && (
                  <p className="text-xs text-gray-500">
                    {p.config.role} | {p.config.tone} | {p.config.pacing}
                  </p>
                )}
                {p.description && <p className="text-xs text-gray-500 mt-1">{p.description}</p>}
                <p className="text-xs text-gray-400 mt-2">Updated: {new Date(p.updatedAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
