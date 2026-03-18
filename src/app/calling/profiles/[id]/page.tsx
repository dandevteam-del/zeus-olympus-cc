'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, Textarea, Badge } from '@/components/ui'
import { clsx } from 'clsx'

type Profile = {
  id: string
  name: string
  mode: string
  status: string
  version: number
  scriptConfig: any
  voiceConfig: any
  personaConfig: any
  callConfig: any
  powerDialerConfig: any
}

const TABS = ['Script', 'Voice', 'Persona', 'Call Settings', 'Power Dialer'] as const
type Tab = typeof TABS[number]

export default function ProfileEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<Tab>('Script')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    fetch(`/api/calling/profiles/${id}`)
      .then(r => r.json())
      .then(d => setProfile(d.profile))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  const update = (field: string, value: any) => {
    if (!profile) return
    setProfile({ ...profile, [field]: value })
    setDirty(true)
  }

  const save = async () => {
    if (!profile || !dirty) return
    setSaving(true)
    try {
      const res = await fetch(`/api/calling/profiles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile.name,
          mode: profile.mode,
          scriptConfig: profile.scriptConfig,
          voiceConfig: profile.voiceConfig,
          personaConfig: profile.personaConfig,
          callConfig: profile.callConfig,
          powerDialerConfig: profile.powerDialerConfig,
        }),
      })
      if (res.ok) {
        const d = await res.json()
        setProfile(d.profile)
        setDirty(false)
      }
    } finally {
      setSaving(false)
    }
  }

  const activate = async () => {
    const res = await fetch(`/api/calling/profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ACTIVE' }),
    })
    if (res.ok) {
      const d = await res.json()
      setProfile(d.profile)
    }
  }

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>
  if (!profile) return <p className="text-sm text-red-600">Profile not found</p>

  const pc = profile.personaConfig ?? {}
  const vc = profile.voiceConfig ?? {}
  const sc = profile.scriptConfig ?? {}
  const cc = profile.callConfig ?? {}
  const pdc = profile.powerDialerConfig ?? {}

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-3">
            <Input
              value={profile.name}
              onChange={e => update('name', e.target.value)}
              className="text-lg font-semibold w-64"
            />
            <Badge tone={profile.status === 'ACTIVE' ? 'green' : 'yellow'}>{profile.status}</Badge>
            <span className="text-xs text-gray-400">v{profile.version}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <select
              value={profile.mode}
              onChange={e => update('mode', e.target.value)}
              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
            >
              <option value="RAPID_DIAL">Rapid Dial</option>
              <option value="POWER_DIALER">Power Dialer</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          {profile.status === 'DRAFT' && (
            <Button variant="secondary" onClick={activate}>Activate</Button>
          )}
          <Button onClick={save} disabled={!dirty || saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              'px-3 py-2 text-sm font-medium border-b-2 -mb-px',
              tab === t
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        {tab === 'Persona' && (
          <div className="space-y-4 max-w-xl">
            <div>
              <label className="text-xs font-medium text-gray-500">Agent Name</label>
              <Input value={pc.name ?? ''} onChange={e => update('personaConfig', { ...pc, name: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Company Name</label>
              <Input value={pc.companyName ?? ''} onChange={e => update('personaConfig', { ...pc, companyName: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Role</label>
              <Input value={pc.role ?? ''} onChange={e => update('personaConfig', { ...pc, role: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Tone</label>
              <select
                value={pc.tone ?? 'professional'}
                onChange={e => update('personaConfig', { ...pc, tone: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                {['professional', 'casual', 'warm', 'authoritative', 'empathetic'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Pacing</label>
              <div className="flex gap-2 mt-1">
                {['fast', 'moderate', 'slow'].map(p => (
                  <button
                    key={p}
                    onClick={() => update('personaConfig', { ...pc, pacing: p })}
                    className={clsx(
                      'rounded-md px-3 py-1 text-sm',
                      pc.pacing === p ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Traits</label>
              <Input
                value={(pc.traits ?? []).join(', ')}
                onChange={e => update('personaConfig', { ...pc, traits: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                placeholder="friendly, curious, empathetic"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">First Message Template</label>
              <Textarea
                rows={3}
                value={pc.firstMessage ?? ''}
                onChange={e => update('personaConfig', { ...pc, firstMessage: e.target.value })}
                placeholder="Hi {{firstName}}, this is {{agentName}} from {{companyName}}..."
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Voicemail Message</label>
              <Textarea
                rows={3}
                value={pc.voicemailMessage ?? ''}
                onChange={e => update('personaConfig', { ...pc, voicemailMessage: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Custom Instructions</label>
              <Textarea
                rows={5}
                value={pc.customInstructions ?? ''}
                onChange={e => update('personaConfig', { ...pc, customInstructions: e.target.value })}
              />
            </div>
          </div>
        )}

        {tab === 'Voice' && (
          <div className="space-y-4 max-w-xl">
            <div>
              <label className="text-xs font-medium text-gray-500">Provider</label>
              <select
                value={vc.provider ?? '11labs'}
                onChange={e => update('voiceConfig', { ...vc, provider: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="11labs">ElevenLabs</option>
                <option value="vapi">VAPI</option>
                <option value="openai">OpenAI</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Voice ID</label>
              <Input value={vc.voiceId ?? ''} onChange={e => update('voiceConfig', { ...vc, voiceId: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Model</label>
              <select
                value={vc.model ?? 'eleven_flash_v2_5'}
                onChange={e => update('voiceConfig', { ...vc, model: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="eleven_flash_v2_5">Flash v2.5 (lowest latency)</option>
                <option value="eleven_turbo_v2_5">Turbo v2.5</option>
                <option value="eleven_multilingual_v2">Multilingual v2</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Stability: {(vc.stability ?? 0.5).toFixed(2)}</label>
              <input type="range" min="0" max="1" step="0.01" value={vc.stability ?? 0.5}
                onChange={e => update('voiceConfig', { ...vc, stability: parseFloat(e.target.value) })}
                className="w-full" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Similarity: {(vc.similarityBoost ?? 0.75).toFixed(2)}</label>
              <input type="range" min="0" max="1" step="0.01" value={vc.similarityBoost ?? 0.75}
                onChange={e => update('voiceConfig', { ...vc, similarityBoost: parseFloat(e.target.value) })}
                className="w-full" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Speed: {(vc.speed ?? 1).toFixed(2)}</label>
              <input type="range" min="0.5" max="2" step="0.05" value={vc.speed ?? 1}
                onChange={e => update('voiceConfig', { ...vc, speed: parseFloat(e.target.value) })}
                className="w-full" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Style: {(vc.style ?? 0).toFixed(2)}</label>
              <input type="range" min="0" max="1" step="0.01" value={vc.style ?? 0}
                onChange={e => update('voiceConfig', { ...vc, style: parseFloat(e.target.value) })}
                className="w-full" />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={vc.useSpeakerBoost ?? false}
                onChange={e => update('voiceConfig', { ...vc, useSpeakerBoost: e.target.checked })} />
              <label className="text-sm text-gray-700">Use Speaker Boost</label>
            </div>
          </div>
        )}

        {tab === 'Script' && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500">Flow Type</label>
                <select
                  value={sc.flowType ?? 'nepq'}
                  onChange={e => update('scriptConfig', { ...sc, flowType: e.target.value })}
                  className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="nepq">NEPQ</option>
                  <option value="qualification">Qualification</option>
                  <option value="appointment">Appointment Setting</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">Max Duration (sec)</label>
                <Input
                  type="number"
                  value={sc.maxDurationSeconds ?? 900}
                  onChange={e => update('scriptConfig', { ...sc, maxDurationSeconds: parseInt(e.target.value) || 900 })}
                  className="w-32"
                />
              </div>
            </div>

            {/* Flow nodes */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-2 block">Flow Nodes ({(sc.nodes ?? []).length})</label>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {(sc.nodes ?? []).map((node: any, i: number) => (
                  <div key={node.id} className="min-w-48 rounded-lg border border-gray-200 p-3 bg-gray-50">
                    <div className="text-sm font-medium text-gray-900">{node.name}</div>
                    <div className="text-xs text-gray-500 mt-1">{node.id}</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {node.questions?.length ?? 0} questions, {node.transitions?.length ?? 0} transitions
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500">End Call Phrases</label>
              <Input
                value={(sc.endCallPhrases ?? []).join(', ')}
                onChange={e => update('scriptConfig', { ...sc, endCallPhrases: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500">Global Directives</label>
              <Textarea
                rows={4}
                value={(sc.globalDirectives ?? []).join('\n')}
                onChange={e => update('scriptConfig', { ...sc, globalDirectives: e.target.value.split('\n').filter(Boolean) })}
                placeholder="One directive per line..."
              />
            </div>
          </div>
        )}

        {tab === 'Call Settings' && (
          <div className="space-y-4 max-w-xl">
            <div>
              <label className="text-xs font-medium text-gray-500">Phone Pool Strategy</label>
              <select
                value={cc.phonePoolStrategy ?? 'round_robin'}
                onChange={e => update('callConfig', { ...cc, phonePoolStrategy: e.target.value })}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="round_robin">Round Robin</option>
                <option value="least_recent">Least Recently Used</option>
                <option value="geo_match">Geo Match</option>
                <option value="reputation">Reputation (Best Answer Rate)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500">Max Calls/Day</label>
                <Input type="number" value={cc.maxCallsPerDay ?? 500}
                  onChange={e => update('callConfig', { ...cc, maxCallsPerDay: parseInt(e.target.value) || 500 })} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500">Max Calls/Hour/Number</label>
                <Input type="number" value={cc.maxCallsPerHourPerNumber ?? 30}
                  onChange={e => update('callConfig', { ...cc, maxCallsPerHourPerNumber: parseInt(e.target.value) || 30 })} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500">Silence Timeout (sec)</label>
              <Input type="number" value={cc.silenceTimeoutSeconds ?? 10}
                onChange={e => update('callConfig', { ...cc, silenceTimeoutSeconds: parseInt(e.target.value) || 10 })} />
            </div>
            <div className="space-y-2">
              {[
                { key: 'recordingEnabled', label: 'Recording' },
                { key: 'voicemailDetection', label: 'Voicemail Detection' },
                { key: 'transcriptionEnabled', label: 'Transcription' },
                { key: 'analysisPlanEnabled', label: 'Post-Call Analysis' },
                { key: 'retryOnFailure', label: 'Retry on Failure' },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={cc[key] ?? true}
                    onChange={e => update('callConfig', { ...cc, [key]: e.target.checked })} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}

        {tab === 'Power Dialer' && (
          <div className="space-y-4 max-w-xl">
            {profile.mode !== 'POWER_DIALER' ? (
              <p className="text-sm text-gray-400">Switch profile mode to Power Dialer to configure these settings.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500">Lines</label>
                    <Input type="number" min={1} max={5} value={pdc.lineCount ?? 3}
                      onChange={e => update('powerDialerConfig', { ...pdc, lineCount: parseInt(e.target.value) || 3 })} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500">Max Lines</label>
                    <Input type="number" min={1} max={10} value={pdc.maxLines ?? 5}
                      onChange={e => update('powerDialerConfig', { ...pdc, maxLines: parseInt(e.target.value) || 5 })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">Pace Mode</label>
                  <div className="flex gap-2 mt-1">
                    {['predictive', 'progressive', 'preview'].map(m => (
                      <button key={m}
                        onClick={() => update('powerDialerConfig', { ...pdc, paceMode: m })}
                        className={clsx('rounded-md px-3 py-1 text-sm',
                          pdc.paceMode === m ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'
                        )}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500">AMD Timeout (sec)</label>
                    <Input type="number" value={pdc.amdTimeout ?? 5}
                      onChange={e => update('powerDialerConfig', { ...pdc, amdTimeout: parseInt(e.target.value) || 5 })} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500">Max Attempts/Lead</label>
                    <Input type="number" value={pdc.maxAttemptsPerLead ?? 3}
                      onChange={e => update('powerDialerConfig', { ...pdc, maxAttemptsPerLead: parseInt(e.target.value) || 3 })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500">Abandon Rate Threshold</label>
                  <Input type="number" step="0.01" value={pdc.abandonRateThreshold ?? 0.03}
                    onChange={e => update('powerDialerConfig', { ...pdc, abandonRateThreshold: parseFloat(e.target.value) || 0.03 })} />
                  <p className="text-xs text-gray-400 mt-1">TCPA max: 3% (0.03)</p>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={pdc.amdEnabled ?? true}
                    onChange={e => update('powerDialerConfig', { ...pdc, amdEnabled: e.target.checked })} />
                  AMD (Answering Machine Detection)
                </label>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
