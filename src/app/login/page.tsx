'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { Button, Input } from '@/components/ui'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="text-lg font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-gray-600">Zeus Control Center.</p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-sm text-gray-700">Email</label>
            <Input value={email} onChange={e => setEmail(e.target.value)} type="email" />
          </div>
          <div>
            <label className="text-sm text-gray-700">Password</label>
            <Input value={password} onChange={e => setPassword(e.target.value)} type="password" />
          </div>
          {error ? <div className="text-sm text-red-700">{error}</div> : null}
          <Button
            disabled={loading}
            onClick={async () => {
              setLoading(true)
              setError(null)
              const res = await signIn('credentials', { redirect: true, email, password, callbackUrl: '/dashboard' })
              if (res?.error) setError('Invalid email/password')
              setLoading(false)
            }}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </div>
      </div>
    </div>
  )
}
