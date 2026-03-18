'use client'

import { useEffect, useState } from 'react'
import { clsx } from 'clsx'
import { Button, Badge, Textarea, Input } from '@/components/ui'

interface ConfigItem {
  id: string
  name: string
  category: string
  description: string
  filename: string
}

interface ActiveConfig {
  script: string
  persona: string
  flow: string
  updatedAt: string
  updatedBy: string
}

interface FullConfig {
  [key: string]: any
}

type Tab = 'scripts' | 'personas' | 'flows'

const TAB_LABELS: Record<Tab, string> = {
  scripts: 'Scripts',
  personas: 'Personas',
  flows: 'Conversation Flows',
}

const CATEGORY_COLORS: Record<string, 'green' | 'blue' | 'yellow' | 'gray' | 'red'> = {
  nepq: 'green',
  qualification: 'blue',
  appointment: 'yellow',
  discovery: 'blue',
  custom: 'gray',
}

export default function VoiceConfigPage() {
  const [active, setActive] = useState<ActiveConfig | null>(null)
  const [scripts, setScripts] = useState<ConfigItem[]>([])
  const [personas, setPersonas] = useState<ConfigItem[]>([])
  const [flows, setFlows] = useState<ConfigItem[]>([])
  const [tab, setTab] = useState<Tab>('scripts')
  const [selectedConfig, setSelectedConfig] = useState<FullConfig | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editJson, setEditJson] = useState('')
  const [newConfigMode, setNewConfigMode] = useState(false)
  const [newId, setNewId] = useState('')
  const [newJson, setNewJson] = useState('')
  const [error, setError] = useState<string | null>(null)

  const fetchAll = async () => {
    try {
      const res = await fetch('/api/calling/voice-configs')
      const data = await res.json()
      setActive(data.active)
      setScripts(data.scripts || [])
      setPersonas(data.personas || [])
      setFlows(data.flows || [])
    } catch (err) {
      setError('Failed to load voice configs')
    }
  }

  useEffect(() => {
    fetchAll()
  }, [])

  const items = tab === 'scripts' ? scripts : tab === 'personas' ? personas : flows
  const activeKey = tab === 'scripts' ? 'script' : tab === 'personas' ? 'persona' : 'flow'
  const activeId = active?.[activeKey as keyof ActiveConfig] || ''

  const handleSelect = async (id: string) => {
    setSelectedId(id)
    setEditMode(false)
    setNewConfigMode(false)
    try {
      const res = await fetch(`/api/calling/voice-configs?type=${tab}&id=${id}`)
      const data = await res.json()
      setSelectedConfig(data.config)
      setEditJson(JSON.stringify(data.config, null, 2))
    } catch {
      setError('Failed to load config details')
    }
  }

  const handleSetActive = async (id: string) => {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/calling/voice-configs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [activeKey]: id }),
      })
      const data = await res.json()
      if (res.ok) {
        setActive(data.active)
      } else {
        setError(data.error || 'Failed to update')
      }
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveEdit = async () => {
    if (!selectedId) return
    setSaving(true)
    setError(null)
    try {
      const parsed = JSON.parse(editJson)
      const res = await fetch('/api/calling/voice-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: tab.replace(/s$/, ''), id: selectedId, data: parsed }),
      })
      if (res.ok) {
        setSelectedConfig(parsed)
        setEditMode(false)
        fetchAll()
      } else {
        const data = await res.json()
        setError(data.error || 'Save failed')
      }
    } catch (err) {
      setError('Invalid JSON')
    } finally {
      setSaving(false)
    }
  }

  const handleCreate = async () => {
    if (!newId.trim()) { setError('ID is required'); return }
    setSaving(true)
    setError(null)
    try {
      const parsed = JSON.parse(newJson)
      const res = await fetch('/api/calling/voice-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: tab.replace(/s$/, ''), id: newId.trim(), data: parsed }),
      })
      if (res.ok) {
        setNewConfigMode(false)
        setNewId('')
        setNewJson('')
        fetchAll()
      } else {
        const data = await res.json()
        setError(data.error || 'Create failed')
      }
    } catch {
      setError('Invalid JSON')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(`Delete ${id}? This cannot be undone.`)) return
    setError(null)
    try {
      const res = await fetch(`/api/calling/voice-configs?type=${tab}&id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        if (selectedId === id) { setSelectedConfig(null); setSelectedId(null) }
        fetchAll()
      } else {
        const data = await res.json()
        setError(data.error || 'Delete failed')
      }
    } catch {
      setError('Network error')
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Voice Configuration</h2>
          <p className="text-sm text-gray-500">
            Manage scripts, personas, and conversation flows for all calling platforms
          </p>
        </div>
        <Button variant="secondary" onClick={() => { setNewConfigMode(true); setSelectedConfig(null); setSelectedId(null); setEditMode(false) }}>
          + New Config
        </Button>
      </div>

      {/* Active Config Summary */}
      {active && (
        <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div className="text-xs font-medium text-gray-500 uppercase mb-1">Active Configuration</div>
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-gray-500">Script:</span>{' '}
              <span className="font-medium text-gray-900">{active.script}</span>
            </div>
            <div>
              <span className="text-gray-500">Persona:</span>{' '}
              <span className="font-medium text-gray-900">{active.persona}</span>
            </div>
            <div>
              <span className="text-gray-500">Flow:</span>{' '}
              <span className="font-medium text-gray-900">{active.flow}</span>
            </div>
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Updated {active.updatedAt ? new Date(active.updatedAt).toLocaleString() : 'N/A'} by {active.updatedBy || 'unknown'}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
          <button className="ml-2 text-red-500 hover:text-red-700" onClick={() => setError(null)}>dismiss</button>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-4 flex gap-1 border-b border-gray-200">
        {(Object.keys(TAB_LABELS) as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => { setTab(t); setSelectedConfig(null); setSelectedId(null); setEditMode(false); setNewConfigMode(false) }}
            className={clsx(
              'px-3 py-2 text-sm font-medium border-b-2 -mb-px',
              tab === t ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            )}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Config List */}
        <div className="lg:col-span-1">
          <div className="space-y-2">
            {items.map(item => (
              <div
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={clsx(
                  'rounded-lg border p-3 cursor-pointer transition',
                  selectedId === item.id ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:border-gray-300 bg-white',
                  activeId === item.id && 'ring-2 ring-green-500/30'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-900">{item.name}</div>
                  <div className="flex items-center gap-1">
                    <Badge tone={CATEGORY_COLORS[item.category] || 'gray'}>{item.category}</Badge>
                    {activeId === item.id && <Badge tone="green">active</Badge>}
                  </div>
                </div>
                <div className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</div>
                <div className="mt-2 flex gap-1">
                  {activeId !== item.id && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleSetActive(item.id) }}
                      disabled={saving}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(item.id) }}
                    className="text-xs text-red-500 hover:text-red-700 ml-auto"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <div className="text-sm text-gray-400 text-center py-8">No {tab} configured</div>
            )}
          </div>
        </div>

        {/* Detail / Editor Panel */}
        <div className="lg:col-span-2">
          {newConfigMode && (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                New {tab === 'scripts' ? 'Script' : tab === 'personas' ? 'Persona' : 'Flow'}
              </h3>
              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-500 mb-1">ID (alphanumeric + hyphens)</label>
                <Input value={newId} onChange={e => setNewId(e.target.value)} placeholder="my-custom-script" />
              </div>
              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-500 mb-1">Config JSON</label>
                <Textarea
                  rows={16}
                  value={newJson}
                  onChange={e => setNewJson(e.target.value)}
                  placeholder='{"name": "My Script", "category": "custom", "description": "...", "firstMessage": "..."}'
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</Button>
                <Button variant="secondary" onClick={() => setNewConfigMode(false)}>Cancel</Button>
              </div>
            </div>
          )}

          {selectedConfig && !newConfigMode && (
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-900">
                  {selectedConfig.name || selectedId}
                </h3>
                <div className="flex gap-2">
                  {!editMode && (
                    <Button variant="secondary" onClick={() => setEditMode(true)}>Edit JSON</Button>
                  )}
                  {editMode && (
                    <>
                      <Button onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
                      <Button variant="secondary" onClick={() => { setEditMode(false); setEditJson(JSON.stringify(selectedConfig, null, 2)) }}>Cancel</Button>
                    </>
                  )}
                </div>
              </div>

              {editMode ? (
                <Textarea
                  rows={24}
                  value={editJson}
                  onChange={e => setEditJson(e.target.value)}
                  className="font-mono text-xs"
                />
              ) : (
                <div className="space-y-3">
                  {/* Key fields rendered nicely based on type */}
                  {selectedConfig.description && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Description</div>
                      <div className="text-sm text-gray-900">{selectedConfig.description}</div>
                    </div>
                  )}

                  {selectedConfig.firstMessage && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">First Message / Opening</div>
                      <div className="text-sm text-gray-900 bg-gray-50 rounded p-2 font-mono">
                        {selectedConfig.firstMessage}
                      </div>
                    </div>
                  )}

                  {selectedConfig.psychology && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Psychology</div>
                      <div className="text-sm text-gray-700 italic">{selectedConfig.psychology}</div>
                    </div>
                  )}

                  {selectedConfig.systemPromptExtension && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">System Prompt Extension</div>
                      <div className="text-sm text-gray-900 bg-gray-50 rounded p-2">{selectedConfig.systemPromptExtension}</div>
                    </div>
                  )}

                  {/* Persona fields */}
                  {selectedConfig.tone && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs font-medium text-gray-500">Tone</div>
                        <div className="text-sm text-gray-900">{selectedConfig.tone}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500">Pacing</div>
                        <div className="text-sm text-gray-900">{selectedConfig.pacing}</div>
                      </div>
                    </div>
                  )}

                  {selectedConfig.traits && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Traits</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedConfig.traits.map((t: string) => (
                          <Badge key={t} tone="blue">{t}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedConfig.customInstructions && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Custom Instructions</div>
                      <div className="text-sm text-gray-900 bg-gray-50 rounded p-2">{selectedConfig.customInstructions}</div>
                    </div>
                  )}

                  {selectedConfig.voiceConfig && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Voice</div>
                      <div className="text-sm text-gray-900">
                        {selectedConfig.voiceConfig.provider} / {selectedConfig.voiceConfig.voiceId}
                        {selectedConfig.voiceConfig.speed && ` @ ${selectedConfig.voiceConfig.speed}x`}
                      </div>
                    </div>
                  )}

                  {/* Flow nodes */}
                  {selectedConfig.nodes && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-2">
                        Conversation Nodes ({selectedConfig.nodes.length})
                      </div>
                      <div className="space-y-2">
                        {selectedConfig.nodes.map((node: any, i: number) => (
                          <div key={node.id} className="rounded border border-gray-100 bg-gray-50 p-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-gray-400">{i + 1}.</span>
                              <span className="text-sm font-medium text-gray-900">{node.name}</span>
                              {node.maxTimeSeconds && (
                                <span className="text-xs text-gray-400">{node.maxTimeSeconds}s max</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-600 mt-1">{node.systemPrompt?.substring(0, 120)}...</div>
                            {node.transitions?.length > 0 && (
                              <div className="text-xs text-gray-400 mt-1">
                                Transitions: {node.transitions.map((t: any) => t.targetNode).join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedConfig.globalDirectives && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Global Directives</div>
                      <ul className="text-sm text-gray-700 list-disc list-inside mt-1">
                        {selectedConfig.globalDirectives.map((d: string, i: number) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedConfig.metrics && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Performance Metrics</div>
                      <div className="grid grid-cols-3 gap-2 mt-1">
                        <div className="rounded bg-gray-50 p-2 text-center">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round((selectedConfig.metrics.engagementRate || 0) * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Engagement</div>
                        </div>
                        <div className="rounded bg-gray-50 p-2 text-center">
                          <div className="text-lg font-semibold text-gray-900">
                            {selectedConfig.metrics.avgConversationDuration || 0}s
                          </div>
                          <div className="text-xs text-gray-500">Avg Duration</div>
                        </div>
                        <div className="rounded bg-gray-50 p-2 text-center">
                          <div className="text-lg font-semibold text-gray-900">
                            {Math.round((selectedConfig.metrics.conversionRate || 0) * 100)}%
                          </div>
                          <div className="text-xs text-gray-500">Conversion</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedConfig.tags && (
                    <div>
                      <div className="text-xs font-medium text-gray-500">Tags</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedConfig.tags.map((t: string) => (
                          <Badge key={t} tone="gray">{t}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Raw JSON fallback */}
                  <details className="mt-4">
                    <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">View raw JSON</summary>
                    <pre className="mt-2 text-xs font-mono bg-gray-50 rounded p-3 overflow-auto max-h-64 text-gray-700">
                      {JSON.stringify(selectedConfig, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          )}

          {!selectedConfig && !newConfigMode && (
            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-12 text-center text-sm text-gray-400">
              Select a config from the list to view details, or click "+ New Config" to create one.
              <br /><br />
              Drop JSON files into <code className="text-xs bg-gray-100 px-1 rounded">voice-configs/{tab}/</code> to add configs from the filesystem.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
