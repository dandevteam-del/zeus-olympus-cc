'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button, Badge } from '@/components/ui'
import {
  DEFAULT_SCRIPT_CONFIG,
  DEFAULT_VOICE_CONFIG,
  DEFAULT_PERSONA_CONFIG,
  DEFAULT_CALL_CONFIG,
} from '@/lib/calling/defaults'

type Profile = {
  id: string
  name: string
  mode: string
  status: string
  version: number
  updatedAt: string
  _count: { calls: number }
}

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/calling/profiles')
      .then(r => r.json())
      .then(d => setProfiles(d.profiles ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const createProfile = async () => {
    const name = prompt('Profile name:')
    if (!name) return
    const res = await fetch('/api/calling/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mode: 'RAPID_DIAL',
        scriptConfig: DEFAULT_SCRIPT_CONFIG,
        voiceConfig: DEFAULT_VOICE_CONFIG,
        personaConfig: DEFAULT_PERSONA_CONFIG,
        callConfig: DEFAULT_CALL_CONFIG,
      }),
    })
    if (res.ok) {
      const d = await res.json()
      setProfiles(prev => [d.profile, ...prev])
    }
  }

  const statusTone = (s: string) => {
    switch (s) {
      case 'ACTIVE': return 'green'
      case 'DRAFT': return 'yellow'
      case 'ARCHIVED': return 'gray'
      default: return 'gray' as const
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Calling Profiles</h2>
        <Button onClick={createProfile}>+ New Profile</Button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : profiles.length === 0 ? (
        <p className="text-sm text-gray-400">No profiles yet. Create one to get started.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase">
              <th className="pb-2">Name</th>
              <th className="pb-2">Mode</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Version</th>
              <th className="pb-2">Calls</th>
              <th className="pb-2">Updated</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map(p => (
              <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3">
                  <Link href={`/calling/profiles/${p.id}`} className="text-blue-700 hover:underline font-medium">
                    {p.name}
                  </Link>
                </td>
                <td className="py-3">
                  <Badge tone={p.mode === 'RAPID_DIAL' ? 'blue' : 'green'}>
                    {p.mode === 'RAPID_DIAL' ? 'Rapid Dial' : 'Power Dialer'}
                  </Badge>
                </td>
                <td className="py-3"><Badge tone={statusTone(p.status) as any}>{p.status}</Badge></td>
                <td className="py-3 text-gray-500">v{p.version}</td>
                <td className="py-3 text-gray-500">{p._count.calls}</td>
                <td className="py-3 text-gray-400 text-xs">{new Date(p.updatedAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
