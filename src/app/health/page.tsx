'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui'

export default function HealthPage() {
  const [data, setData] = useState<any>(null)
  const [err, setErr] = useState<string | null>(null)

  async function refresh() {
    setErr(null)
    const res = await fetch('/api/health')
    const json = await res.json()
    if (!res.ok) { setErr(json.error || 'health failed'); return }
    setData(json)
  }

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 3000)
    return () => clearInterval(t)
  }, [])

  return (
    <div>
      <h1 className="text-xl font-semibold">Health</h1>
      <p className="text-sm text-gray-600">DB + Redis liveness.</p>

      {err ? <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm font-semibold">Database</div>
          <div className="mt-2">
            <Badge tone={data?.db?.ok ? 'green' : 'red'}>{data?.db?.ok ? 'OK' : 'DOWN'}</Badge>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm font-semibold">Redis</div>
          <div className="mt-2">
            <Badge tone={data?.redis?.ok ? 'green' : 'red'}>{data?.redis?.ok ? 'OK' : 'DOWN'}</Badge>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm font-semibold">Latency</div>
          <div className="mt-2 text-sm"><span className="font-mono">{data?.latencyMs ?? '--'}</span> ms</div>
        </div>
      </div>
    </div>
  )
}
