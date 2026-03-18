'use client'

import { Shield } from 'lucide-react'
import { motion } from 'framer-motion'

interface ThreatIndicatorProps {
  threatLevel: 'green' | 'yellow' | 'orange' | 'red'
  activeThreats: number
  lastScan?: string
}

const LEVEL_CONFIG = {
  green:  { label: 'ALL CLEAR',  color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)' },
  yellow: { label: 'ADVISORY',   color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
  orange: { label: 'ELEVATED',   color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)' },
  red:    { label: 'CRITICAL',   color: '#ef4444', bg: 'rgba(239,68,68,0.08)',  border: 'rgba(239,68,68,0.2)' },
}

export default function ThreatIndicator({ threatLevel, activeThreats, lastScan }: ThreatIndicatorProps) {
  const cfg = LEVEL_CONFIG[threatLevel]

  return (
    <div
      className="jarvis-glass p-5 flex flex-col items-center gap-4"
      style={{ borderColor: cfg.border }}
    >
      <div className="text-xs font-mono tracking-widest text-white/30 uppercase">Tactical Status</div>

      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="relative"
      >
        <Shield className="w-14 h-14" style={{ color: cfg.color }} />
        <div
          className="absolute inset-0 rounded-full blur-xl"
          style={{ backgroundColor: cfg.color, opacity: 0.15 }}
        />
      </motion.div>

      <div className="text-center">
        <div
          className="text-sm font-mono font-bold tracking-wider"
          style={{ color: cfg.color }}
        >
          {cfg.label}
        </div>
        {activeThreats > 0 && (
          <div className="text-[10px] text-white/40 mt-1">
            {activeThreats} active threat{activeThreats !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {lastScan && (
        <div className="text-[9px] text-white/20 font-mono">
          Last scan: {new Date(lastScan).toLocaleTimeString()}
        </div>
      )}
    </div>
  )
}
