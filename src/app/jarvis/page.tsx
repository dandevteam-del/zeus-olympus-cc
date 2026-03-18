'use client'

import { useEffect, useState, useCallback } from 'react'
import JarvisHUD from '@/components/jarvis/JarvisHUD'
import ZeusOrb, { type OrbState } from '@/components/jarvis/ZeusOrb'
import AgentControlPanel, { type AgentData } from '@/components/jarvis/AgentControlPanel'
import WorkflowFeed from '@/components/jarvis/WorkflowFeed'
import BusinessIntelPanel from '@/components/jarvis/BusinessIntelPanel'
import SkillsVault, { type SkillItem } from '@/components/jarvis/SkillsVault'
import BottomActionBar from '@/components/jarvis/BottomActionBar'
import ThreatIndicator from '@/components/jarvis/ThreatIndicator'
import SystemVitals from '@/components/jarvis/SystemVitals'
import { useVoice } from '@/hooks/useVoice'

/* ─── Types matching existing APIs ─── */

interface OlympusStatus {
  zeus: {
    role: string; status: string; uptime: number
    memoryUsage: number; memoryTotal: number; handlers: number
    config: { provider: string; model: string }
  }
  poseidon: { connected: boolean; lastHeartbeat: string | null; clientCount: number }
  hades: {
    connected: boolean; lastHeartbeat: string | null; agencyCount: number
    revenue: { mrr: number; arr: number }; engines: string[]
  }
}

interface ZeusMetrics {
  zeus_engine: { running: boolean; provider: string; model: string; skills_active: number; uptime_seconds: number }
  features: {
    skills: { total: number; active: number; categories: string[] }
    aioc: { departments: number; agents: number }
    revenue: { engines: number; mrr: number; arr: number; customers: number }
  }
  agencies: { total: number; active: number; list: Array<{ id: string; name: string; department: string; status: string; agents: number }> }
}

interface VoiceData {
  stats: { totalCalls: number; totalDurationMinutes: number; totalCost: number; avgDurationSeconds: number }
}

interface HealthData {
  ok: boolean; latencyMs: number; db: { ok: boolean }; redis: { ok: boolean }
}

interface JarvisStatus {
  systemVitals: { cpu: { cores: number; usage: number }; memory: { percentage: number; used: number; total: number }; uptime: number }
  tacticalSituation: { threatLevel: 'green' | 'yellow' | 'orange' | 'red'; activeThreats: number; lastScan: string }
  swarmStats: { totalTasks: number; activeAgents: number; activeSwarms: number }
}

interface FeedEntry {
  id: string; type: 'command' | 'routing' | 'tool' | 'api' | 'complete' | 'error'
  message: string; timestamp: string; status?: 'success' | 'failed' | 'active' | 'pending'
}

/* ─── Default agents (wired to Zeus JARVIS framework) ─── */

const DEFAULT_AGENTS: AgentData[] = [
  { id: 'sales', name: 'Sales Agent', role: 'Revenue & Lead Gen', status: 'idle', confidence: 92 },
  { id: 'research', name: 'Research Agent', role: 'Intelligence Fusion', status: 'idle', confidence: 88 },
  { id: 'cfo', name: 'CFO Agent', role: 'Financial Analysis', status: 'idle', confidence: 95 },
  { id: 'outreach', name: 'Outreach Agent', role: 'Campaign Execution', status: 'idle', confidence: 85 },
  { id: 'builder', name: 'Builder Agent', role: 'Code & Deploy', status: 'idle', confidence: 90 },
  { id: 'debug', name: 'Debug Agent', role: 'Self-Healing', status: 'idle', confidence: 87 },
  { id: 'memory', name: 'Memory Agent', role: 'Knowledge & Recall', status: 'idle', confidence: 94 },
  { id: 'automation', name: 'Automation Agent', role: 'Workflow Engine', status: 'idle', confidence: 91 },
]

/* ─── Main page ─── */

export default function JarvisPage() {
  const [olympus, setOlympus] = useState<OlympusStatus | null>(null)
  const [metrics, setMetrics] = useState<ZeusMetrics | null>(null)
  const [voice, setVoice] = useState<VoiceData | null>(null)
  const [health, setHealth] = useState<HealthData | null>(null)
  const [jarvis, setJarvis] = useState<JarvisStatus | null>(null)
  const [orbState, setOrbState] = useState<OrbState>('idle')
  const [agents, setAgents] = useState<AgentData[]>(DEFAULT_AGENTS)
  const [feedEntries, setFeedEntries] = useState<FeedEntry[]>([])
  const [queue, setQueue] = useState({ waiting: 0, active: 0, failed: 0, completed: 0 })
  const [skills, setSkills] = useState<SkillItem[]>([])

  /* ─── REST fetching ─── */

  const fetchAll = useCallback(async () => {
    const [olympusRes, metricsRes, voiceRes, healthRes, jarvisRes] = await Promise.allSettled([
      fetch('/api/olympus/status').then(r => r.json()),
      fetch('/api/zeus/metrics').then(r => r.json()),
      fetch('/api/voice/history').then(r => r.json()),
      fetch('/api/health').then(r => r.json()),
      fetch('/api/jarvis/status').then(r => r.json()),
    ])

    if (olympusRes.status === 'fulfilled') setOlympus(olympusRes.value)
    if (metricsRes.status === 'fulfilled') {
      const m = metricsRes.value as ZeusMetrics
      setMetrics(m)

      // Derive skills from metrics categories
      if (m.features?.skills?.categories) {
        const derived: SkillItem[] = m.features.skills.categories.map((cat, i) => ({
          id: `skill-${i}`,
          name: cat.charAt(0).toUpperCase() + cat.slice(1),
          category: cat,
          status: 'active' as const,
        }))
        setSkills(derived)
      }

      // Update agents from agencies
      if (m.agencies?.list?.length > 0) {
        setAgents(prev => {
          const updated = [...prev]
          m.agencies.list.forEach((agency, i) => {
            if (i < updated.length) {
              updated[i] = {
                ...updated[i],
                name: agency.name,
                role: agency.department,
                status: agency.status === 'active' ? 'active' : 'idle',
              }
            }
          })
          return updated
        })
      }
    }
    if (voiceRes.status === 'fulfilled') setVoice(voiceRes.value)
    if (healthRes.status === 'fulfilled') setHealth(healthRes.value)
    if (jarvisRes.status === 'fulfilled') setJarvis(jarvisRes.value)

    // Update orb state based on system activity
    if (olympusRes.status === 'fulfilled') {
      const o = olympusRes.value as OlympusStatus
      if (o.zeus.status === 'active') {
        setOrbState(prev => prev === 'listening' ? prev : 'idle')
      }
    }
  }, [])

  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 15000)
    return () => clearInterval(interval)
  }, [fetchAll])

  /* ─── SSE for live events ─── */

  useEffect(() => {
    const es = new EventSource('/api/events')

    es.addEventListener('status', (evt: any) => {
      try {
        const data = JSON.parse(evt.data)

        if (data.queue) setQueue(data.queue)

        // Convert jobs to feed entries
        if (data.jobs?.length) {
          const entries: FeedEntry[] = data.jobs.slice(0, 30).map((j: any) => ({
            id: j.id || `job-${Date.now()}-${Math.random()}`,
            type: j.status === 'SUCCEEDED' ? 'complete' : j.status === 'FAILED' ? 'error' : 'tool',
            message: `${j.skill || 'Job'} — ${j.status}`,
            timestamp: j.createdAt || new Date().toISOString(),
            status: j.status === 'SUCCEEDED' ? 'success' : j.status === 'FAILED' ? 'failed' : j.status === 'RUNNING' ? 'active' : 'pending',
          }))
          setFeedEntries(entries)
        }

        // Convert logs to feed entries (append)
        if (data.logs?.length) {
          const logEntries: FeedEntry[] = data.logs.slice(0, 15).map((l: any) => ({
            id: l.id || `log-${Date.now()}-${Math.random()}`,
            type: l.level === 'error' ? 'error' : 'api',
            message: l.message,
            timestamp: l.createdAt || new Date().toISOString(),
            status: l.level === 'error' ? 'failed' : 'success',
          }))
          setFeedEntries(prev => {
            const combined = [...prev.filter(e => !e.id.startsWith('log-')), ...logEntries]
            return combined.slice(-50) // keep last 50
          })
        }
      } catch {}
    })

    return () => es.close()
  }, [])

  /* ─── Voice activation ─── */

  const voiceControl = useVoice({
    onStateChange: (state) => {
      // Map voice states to orb states
      setOrbState(state as OrbState)
    },
    onTranscript: (text) => {
      setFeedEntries(prev => [...prev, {
        id: `voice-${Date.now()}`,
        type: 'command',
        message: `Voice: "${text}"`,
        timestamp: new Date().toISOString(),
        status: 'active',
      }])
    },
    onResponse: (text) => {
      setFeedEntries(prev => [...prev, {
        id: `response-${Date.now()}`,
        type: 'complete',
        message: `Zeus: ${text.slice(0, 120)}`,
        timestamp: new Date().toISOString(),
        status: 'success',
      }])
    },
    onError: (error) => {
      setFeedEntries(prev => [...prev, {
        id: `voice-err-${Date.now()}`,
        type: 'error',
        message: error,
        timestamp: new Date().toISOString(),
        status: 'failed',
      }])
    },
  })

  const toggleVoice = () => {
    voiceControl.toggle()
  }

  /* ─── Handlers ─── */

  const handleLaunchAgent = (agentId: string) => {
    setOrbState('executing')
    setAgents(prev =>
      prev.map(a => a.id === agentId ? { ...a, status: 'deploying' as const, currentTask: 'Initializing...' } : a)
    )
    // Reset after demo
    setTimeout(() => {
      setAgents(prev =>
        prev.map(a => a.id === agentId ? { ...a, status: 'active' as const, currentTask: 'Active and monitoring' } : a)
      )
      setOrbState('idle')
    }, 3000)
  }

  const handleRunWorkflow = () => {
    setOrbState('thinking')
    setFeedEntries(prev => [...prev, {
      id: `cmd-${Date.now()}`,
      type: 'command',
      message: 'Workflow execution initiated',
      timestamp: new Date().toISOString(),
      status: 'active',
    }])
    setTimeout(() => setOrbState('idle'), 4000)
  }

  const handleSpawnAgent = () => {
    setOrbState('executing')
    setFeedEntries(prev => [...prev, {
      id: `spawn-${Date.now()}`,
      type: 'routing',
      message: 'Spawning new agent via JARVIS Swarm Controller',
      timestamp: new Date().toISOString(),
      status: 'active',
    }])
    setTimeout(() => setOrbState('idle'), 3000)
  }

  /* ─── Computed values ─── */

  const currentTask = orbState === 'idle'
    ? voiceControl.response
      ? `Zeus: ${voiceControl.response.slice(0, 80)}`
      : `${agents.filter(a => a.status === 'active').length} agents active — all systems nominal`
    : orbState === 'listening'
    ? voiceControl.transcript || 'Awaiting voice command...'
    : orbState === 'thinking'
    ? `Processing: "${voiceControl.transcript.slice(0, 60)}"`
    : orbState === 'executing'
    ? 'Executing task...'
    : voiceControl.response
    ? `"${voiceControl.response.slice(0, 80)}"`
    : 'Speaking response...'

  const threatLevel = jarvis?.tacticalSituation?.threatLevel || (
    olympus?.zeus.status === 'active' && health?.ok ? 'green' : 'yellow'
  )

  return (
    <div className="relative min-h-screen pb-20">
      {/* HUD Overlay */}
      <JarvisHUD />

      {/* Main content */}
      <div className="relative z-10 max-w-[1600px] mx-auto px-8 pt-8 space-y-8">

        {/* ═══ TOP ROW: Threat | Orb | Vitals ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-h-[500px]">
          {/* Threat Indicator */}
          <div className="lg:col-span-3">
            <ThreatIndicator
              threatLevel={threatLevel as any}
              activeThreats={jarvis?.tacticalSituation?.activeThreats ?? 0}
              lastScan={jarvis?.tacticalSituation?.lastScan}
            />
          </div>

          {/* Zeus Orb — Center */}
          <div className="lg:col-span-6 flex justify-center">
            <ZeusOrb
              state={orbState}
              currentTask={currentTask}
              onVoiceClick={toggleVoice}
            />
          </div>

          {/* System Vitals */}
          <div className="lg:col-span-3">
            <SystemVitals
              health={health}
              vitals={jarvis?.systemVitals ?? null}
              zeusUptime={olympus?.zeus.uptime}
              memoryUsage={olympus?.zeus.memoryUsage}
              memoryTotal={olympus?.zeus.memoryTotal}
            />
          </div>
        </div>

        {/* ═══ AGENT CONTROL PANEL ═══ */}
        <AgentControlPanel agents={agents} onLaunch={handleLaunchAgent} />

        {/* ═══ MIDDLE ROW: Workflow Feed | Business Intel ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <WorkflowFeed entries={feedEntries} queue={queue} />
          <BusinessIntelPanel
            leads={metrics?.features?.revenue?.customers ?? 0}
            revenue={metrics?.features?.revenue?.mrr ?? 0}
            calls={voice?.stats?.totalCalls ?? 0}
            skillsActive={metrics?.features?.skills?.active ?? 0}
            skillsTotal={metrics?.features?.skills?.total ?? 0}
            aiocAgents={metrics?.features?.aioc?.agents ?? 0}
            aiocDepts={metrics?.features?.aioc?.departments ?? 0}
          />
        </div>

        {/* ═══ SKILLS VAULT ═══ */}
        <SkillsVault skills={skills} />

        {/* ═══ System Info Footer ═══ */}
        <div className="flex items-center justify-between text-[9px] font-mono text-white/10 pb-2">
          <span>
            {olympus ? `${olympus.zeus.config.provider} / ${olympus.zeus.config.model}` : 'Connecting...'}
          </span>
          <span>
            {metrics ? `${metrics.features.skills.total} skills | ${metrics.features.aioc.agents} AIOC agents | ${metrics.features.revenue.engines} revenue engines` : ''}
          </span>
          <span>
            {jarvis ? `CPU ${jarvis.systemVitals.cpu.usage}% | MEM ${jarvis.systemVitals.memory.percentage}%` : ''}
          </span>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <BottomActionBar
        onRunWorkflow={handleRunWorkflow}
        onSpawnAgent={handleSpawnAgent}
        onVoiceCommand={toggleVoice}
      />
    </div>
  )
}
