'use client'

import { motion } from 'framer-motion'
import { Play, Eye, Bot } from 'lucide-react'

export interface AgentData {
  id: string
  name: string
  role: string
  status: 'active' | 'idle' | 'error' | 'deploying'
  currentTask?: string
  confidence?: number
}

interface AgentControlPanelProps {
  agents: AgentData[]
  onLaunch?: (id: string) => void
}

const STATUS_COLORS = {
  active: { dot: 'bg-emerald-400', border: 'border-emerald-500/20', text: 'text-emerald-400' },
  idle: { dot: 'bg-cyan-400/50', border: 'border-cyan-500/10', text: 'text-cyan-400/60' },
  error: { dot: 'bg-red-400', border: 'border-red-500/20', text: 'text-red-400' },
  deploying: { dot: 'bg-amber-400 animate-pulse', border: 'border-amber-500/20', text: 'text-amber-400' },
}

function AgentCard({ agent, onLaunch }: { agent: AgentData; onLaunch?: (id: string) => void }) {
  const colors = STATUS_COLORS[agent.status]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, borderColor: 'rgba(0,240,255,0.2)' }}
      className={`jarvis-glass p-5 ${colors.border} transition-colors cursor-default`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Bot size={18} className="text-cyan-400/40 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white/90 truncate">{agent.name}</div>
            <div className="text-xs text-white/30 font-mono">{agent.role}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${colors.dot}`} />
          <span className={`text-[9px] font-mono uppercase ${colors.text}`}>
            {agent.status}
          </span>
        </div>
      </div>

      {/* Current task */}
      {agent.currentTask && (
        <div className="text-[10px] text-white/30 font-mono truncate mb-2 pl-6">
          {agent.currentTask}
        </div>
      )}

      {/* Confidence bar */}
      {agent.confidence !== undefined && (
        <div className="mb-2 pl-6">
          <div className="flex justify-between mb-0.5">
            <span className="text-[9px] text-white/20 font-mono">Confidence</span>
            <span className="text-[9px] text-white/40 font-mono">{agent.confidence}%</span>
          </div>
          <div className="h-[3px] bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${agent.confidence}%`,
                background: agent.confidence > 70
                  ? 'linear-gradient(90deg, #10b981, #00f0ff)'
                  : agent.confidence > 40
                  ? 'linear-gradient(90deg, #f59e0b, #eab308)'
                  : 'linear-gradient(90deg, #ef4444, #f97316)',
              }}
            />
          </div>
        </div>
      )}

      {/* Action button */}
      <div className="flex justify-end">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onLaunch?.(agent.id)}
          className={`
            flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono
            transition-all cursor-pointer
            ${agent.status === 'idle'
              ? 'bg-cyan-500/10 text-cyan-400/80 border border-cyan-500/20 hover:bg-cyan-500/20'
              : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
            }
          `}
        >
          {agent.status === 'idle' ? <Play size={10} /> : <Eye size={10} />}
          {agent.status === 'idle' ? 'Launch' : 'View'}
        </motion.button>
      </div>
    </motion.div>
  )
}

export default function AgentControlPanel({ agents, onLaunch }: AgentControlPanelProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-mono tracking-widest text-white/30 uppercase">Agent Control</div>
        <div className="text-xs font-mono text-cyan-400/40">
          {agents.filter(a => a.status === 'active').length}/{agents.length} active
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-h-[420px] overflow-y-auto jarvis-scroll">
        {agents.map(agent => (
          <AgentCard key={agent.id} agent={agent} onLaunch={onLaunch} />
        ))}
      </div>
    </div>
  )
}
