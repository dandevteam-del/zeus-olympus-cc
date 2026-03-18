'use client'

import { useEffect, useState, useCallback } from 'react'
import { Badge } from '@/components/ui'

interface RoutingConfig {
  phase1_tierBased: boolean
  phase2_dynamicLoad: boolean
  phase3_gpuAware: boolean
  phase4_predictive: boolean
}

interface RoutingStats {
  totalRequests: number
  phase1Routed: number
  phase2Routed: number
  phase3Routed: number
  phase4Routed: number
  costSaved: number
  latencyImproved: number
}

interface Capabilities {
  tier: string
  hasGPU: boolean
  gpuMemory: number
  availableProviders: string[]
}

const phases = [
  {
    key: 'phase1_tierBased' as const,
    label: 'Phase 1: Tier-Based Routing',
    description: 'Routes requests based on system tier (edge/laptop/workstation). Low-cost providers for simple tasks.',
    savings: '30-40%',
  },
  {
    key: 'phase2_dynamicLoad' as const,
    label: 'Phase 2: Dynamic Load Routing',
    description: 'Monitors CPU and memory load in real-time. Offloads to cheaper providers when system is busy.',
    savings: '50-60%',
  },
  {
    key: 'phase3_gpuAware' as const,
    label: 'Phase 3: GPU-Aware Local Models',
    description: 'Routes to local models when GPU is available and idle. Zero API cost for qualifying requests.',
    savings: '70-80%',
  },
  {
    key: 'phase4_predictive' as const,
    label: 'Phase 4: Predictive Routing',
    description: 'Learns from historical performance to predict the optimal provider per task type.',
    savings: '80%+',
  },
]

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        enabled ? 'bg-gray-900' : 'bg-gray-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow ring-0 transition-transform duration-200 ease-in-out ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

export default function HardwareRoutingPage() {
  const [config, setConfig] = useState<RoutingConfig>({
    phase1_tierBased: false,
    phase2_dynamicLoad: false,
    phase3_gpuAware: false,
    phase4_predictive: false,
  })
  const [stats, setStats] = useState<RoutingStats | null>(null)
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/hardware-routing')
      const data = await res.json()
      if (data.ok) {
        setConfig(data.config)
        if (data.liveStats) {
          setStats(data.liveStats.stats || null)
          setCapabilities(data.liveStats.capabilities || null)
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [fetchData])

  const togglePhase = async (key: keyof RoutingConfig) => {
    const updated = { ...config, [key]: !config[key] }
    setConfig(updated)

    try {
      await fetch('/api/hardware-routing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: updated[key] }),
      })
    } catch {
      // Revert on error
      setConfig(config)
    }
  }

  const anyEnabled = config.phase1_tierBased || config.phase2_dynamicLoad ||
    config.phase3_gpuAware || config.phase4_predictive

  if (loading) {
    return <div className="text-sm text-gray-500">Loading routing configuration...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Hardware-Aware Routing</h1>
          <p className="text-sm text-gray-500">
            4-phase cost optimization that routes LLM requests based on hardware capabilities
          </p>
        </div>
        <Badge tone={anyEnabled ? 'green' : 'gray'}>
          {anyEnabled ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {/* Phase Toggles */}
      <div className="space-y-3">
        {phases.map((phase) => (
          <div
            key={phase.key}
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">{phase.label}</span>
                <span className="rounded bg-green-50 px-1.5 py-0.5 text-xs text-green-700">
                  {phase.savings} savings
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-500">{phase.description}</p>
            </div>
            <div className="ml-4">
              <Toggle enabled={config[phase.key]} onChange={() => togglePhase(phase.key)} />
            </div>
          </div>
        ))}
      </div>

      {/* Stats */}
      {stats && (
        <div>
          <h2 className="mb-3 text-sm font-semibold text-gray-900">Routing Statistics</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total Requests" value={stats.totalRequests} />
            <StatCard label="Phase 1" value={stats.phase1Routed} />
            <StatCard label="Phase 2" value={stats.phase2Routed} />
            <StatCard label="Phase 3" value={stats.phase3Routed} />
            <StatCard label="Phase 4" value={stats.phase4Routed} />
            <StatCard label="Cost Saved" value={`$${stats.costSaved.toFixed(4)}`} />
            <StatCard label="Latency Improved" value={`${stats.latencyImproved}ms`} />
          </div>
        </div>
      )}

      {/* System Capabilities */}
      {capabilities && (
        <div>
          <h2 className="mb-3 text-sm font-semibold text-gray-900">System Capabilities</h2>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Tier:</span>{' '}
                <span className="font-medium text-gray-900">{capabilities.tier}</span>
              </div>
              <div>
                <span className="text-gray-500">GPU:</span>{' '}
                <span className="font-medium text-gray-900">
                  {capabilities.hasGPU ? `Yes (${capabilities.gpuMemory}MB)` : 'No'}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-gray-500">Available Providers:</span>{' '}
                <span className="font-medium text-gray-900">
                  {capabilities.availableProviders.join(', ')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-gray-900">{value}</div>
    </div>
  )
}
