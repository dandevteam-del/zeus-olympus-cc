'use client'

import { motion } from 'framer-motion'
import { TrendingUp, DollarSign, Phone, Zap, Users, Gauge } from 'lucide-react'

interface BusinessIntelProps {
  leads: number
  revenue: number
  calls: number
  skillsActive: number
  skillsTotal: number
  aiocAgents: number
  aiocDepts: number
  tokenUsage?: number
}

interface KPICardProps {
  label: string
  value: string | number
  sub?: string
  icon: React.ReactNode
  color: string
  glowColor: string
}

function KPICard({ label, value, sub, icon, color, glowColor }: KPICardProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.03, borderColor: glowColor }}
      className="jarvis-glass p-5 transition-all cursor-default group"
    >
      <div className="flex items-start justify-between mb-3">
        <div style={{ color }} className="opacity-50 group-hover:opacity-80 transition-opacity">
          {icon}
        </div>
        <div className="text-[10px] font-mono text-white/20 uppercase">{label}</div>
      </div>
      <div className="text-3xl font-bold font-mono" style={{ color }}>
        {value}
      </div>
      {sub && (
        <div className="text-xs text-white/25 font-mono mt-1">{sub}</div>
      )}
      {/* Bottom accent line */}
      <div
        className="mt-2 h-[2px] rounded-full opacity-20 group-hover:opacity-40 transition-opacity"
        style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}
      />
    </motion.div>
  )
}

export default function BusinessIntelPanel({
  leads, revenue, calls, skillsActive, skillsTotal, aiocAgents, aiocDepts, tokenUsage
}: BusinessIntelProps) {
  return (
    <div className="jarvis-glass p-5">
      <div className="text-xs font-mono tracking-widest text-white/30 uppercase mb-4">Business Intelligence</div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KPICard
          label="Leads"
          value={leads}
          icon={<TrendingUp size={18} />}
          color="#00f0ff"
          glowColor="rgba(0,240,255,0.2)"
        />
        <KPICard
          label="Revenue"
          value={`$${revenue.toLocaleString()}`}
          sub="MRR"
          icon={<DollarSign size={18} />}
          color="#10b981"
          glowColor="rgba(16,185,129,0.2)"
        />
        <KPICard
          label="Calls"
          value={calls}
          icon={<Phone size={18} />}
          color="#3d7eff"
          glowColor="rgba(61,126,255,0.2)"
        />
        <KPICard
          label="Skills"
          value={skillsActive}
          sub={`of ${skillsTotal} total`}
          icon={<Zap size={18} />}
          color="#7c3aed"
          glowColor="rgba(124,58,237,0.2)"
        />
        <KPICard
          label="AIOC"
          value={aiocAgents}
          sub={`${aiocDepts} departments`}
          icon={<Users size={18} />}
          color="#f59e0b"
          glowColor="rgba(245,158,11,0.2)"
        />
        <KPICard
          label="Tokens"
          value={tokenUsage ? `${(tokenUsage / 1000).toFixed(1)}K` : '--'}
          sub="session usage"
          icon={<Gauge size={18} />}
          color="#06b6d4"
          glowColor="rgba(6,182,212,0.2)"
        />
      </div>
    </div>
  )
}
