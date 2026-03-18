'use client'

import { useState, useEffect } from 'react'
import { Button, Input, Badge } from '@/components/ui'

type Profile = {
  id: string
  name: string
  mode: string
  status: string
}

type RecentCall = {
  id: string
  toNumber: string
  status: string
  outcome: string | null
  initiatedAt: string
  durationMs: number | null
  profile: { name: string }
}

export default function CallingPage() {
  const [mode, setMode] = useState<'RAPID_DIAL' | 'POWER_DIALER'>('RAPID_DIAL')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [selectedProfile, setSelectedProfile] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [calling, setCalling] = useState(false)
  const [callResult, setCallResult] = useState<any>(null)
  const [recentCalls, setRecentCalls] = useState<RecentCall[]>([])

  useEffect(() => {
    fetch('/api/calling/profiles')
      .then(r => r.json())
      .then(d => {
        setProfiles(d.profiles ?? [])
        if (d.profiles?.length > 0 && !selectedProfile) {
          setSelectedProfile(d.profiles[0].id)
        }
      })
      .catch(() => {})

    fetch('/api/calling/calls?limit=10')
      .then(r => r.json())
      .then(d => setRecentCalls(d.calls ?? []))
      .catch(() => {})
  }, [])

  const handleCall = async () => {
    if (!phoneNumber || !selectedProfile) return
    setCalling(true)
    setCallResult(null)
    try {
      const res = await fetch('/api/calling/calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toNumber: phoneNumber, profileId: selectedProfile }),
      })
      const data = await res.json()
      setCallResult(data)
      if (data.callId) {
        // Refresh recent calls
        const r = await fetch('/api/calling/calls?limit=10')
        const d = await r.json()
        setRecentCalls(d.calls ?? [])
      }
    } catch (e) {
      setCallResult({ error: 'Failed to initiate call' })
    } finally {
      setCalling(false)
    }
  }

  const outcomeBadge = (outcome: string | null) => {
    if (!outcome) return null
    const tones: Record<string, 'green' | 'yellow' | 'red' | 'blue' | 'gray'> = {
      BOOKED: 'green',
      FOLLOW_UP: 'blue',
      CALLBACK_REQUESTED: 'blue',
      NOT_INTERESTED: 'yellow',
      DNC_REQUESTED: 'red',
      VOICEMAIL_LEFT: 'gray',
      NO_ANSWER_OUTCOME: 'gray',
      CALL_ERROR: 'red',
    }
    return <Badge tone={tones[outcome] ?? 'gray'}>{outcome.replace(/_/g, ' ')}</Badge>
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left panel - Controls */}
      <div className="space-y-4">
        {/* Mode toggle */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <label className="text-xs font-medium text-gray-500 uppercase">Mode</label>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setMode('RAPID_DIAL')}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                mode === 'RAPID_DIAL' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Rapid Dial
            </button>
            <button
              onClick={() => setMode('POWER_DIALER')}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                mode === 'POWER_DIALER' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Power Dialer
            </button>
          </div>
        </div>

        {/* Profile selector */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <label className="text-xs font-medium text-gray-500 uppercase">Profile</label>
          <select
            value={selectedProfile}
            onChange={e => setSelectedProfile(e.target.value)}
            className="mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
            {profiles.length === 0 && <option value="">No profiles</option>}
          </select>
          <a href="/calling/profiles" className="mt-2 inline-block text-xs text-blue-700 hover:underline">
            Manage Profiles
          </a>
        </div>
      </div>

      {/* Center panel - Dial pad or Campaign controls */}
      <div className="lg:col-span-2">
        {mode === 'RAPID_DIAL' ? (
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Rapid Dial</h2>
            <div className="flex gap-3">
              <Input
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                className="text-lg"
              />
              <Button onClick={handleCall} disabled={calling || !phoneNumber || !selectedProfile}>
                {calling ? 'Calling...' : 'Call'}
              </Button>
            </div>
            {callResult && (
              <div className={`mt-4 rounded-md p-3 text-sm ${callResult.error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
                {callResult.error || `Call initiated! ID: ${callResult.callId}`}
              </div>
            )}

            {/* Recent calls */}
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Recent Calls</h3>
              <div className="space-y-2">
                {recentCalls.map(call => (
                  <a
                    key={call.id}
                    href={`/calling/calls?id=${call.id}`}
                    className="flex items-center justify-between rounded-md border border-gray-100 px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <div>
                      <span className="font-mono text-gray-900">{call.toNumber}</span>
                      <span className="ml-2 text-gray-500">{call.profile?.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {outcomeBadge(call.outcome)}
                      <span className="text-xs text-gray-400">
                        {new Date(call.initiatedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </a>
                ))}
                {recentCalls.length === 0 && (
                  <p className="text-sm text-gray-400">No recent calls</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Power Dialer</h2>
            <p className="text-sm text-gray-500 mb-4">
              Select a campaign to start multi-line power dialing.
            </p>
            <a href="/calling/campaigns" className="inline-block">
              <Button>Manage Campaigns</Button>
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
