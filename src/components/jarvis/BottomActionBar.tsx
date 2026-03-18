'use client'

import { motion } from 'framer-motion'
import { Play, Bot, Brain, BarChart3, FileText, Wand2, ArrowLeft, Mic } from 'lucide-react'
import Link from 'next/link'

interface ActionItem {
  label: string
  icon: React.ReactNode
  onClick?: () => void
  href?: string
  color?: string
}

interface BottomActionBarProps {
  onRunWorkflow?: () => void
  onSpawnAgent?: () => void
  onVoiceCommand?: () => void
}

export default function BottomActionBar({ onRunWorkflow, onSpawnAgent, onVoiceCommand }: BottomActionBarProps) {
  const actions: ActionItem[] = [
    { label: 'Run Workflow', icon: <Play size={18} />, onClick: onRunWorkflow, color: '#00f0ff' },
    { label: 'Spawn Agent', icon: <Bot size={18} />, onClick: onSpawnAgent, color: '#3d7eff' },
    { label: 'Voice', icon: <Mic size={18} />, onClick: onVoiceCommand, color: '#7c3aed' },
    { label: 'Memory', icon: <Brain size={18} />, href: '/logs', color: '#10b981' },
    { label: 'Analytics', icon: <BarChart3 size={18} />, href: '/zeus', color: '#f59e0b' },
    { label: 'Proposal', icon: <FileText size={18} />, color: '#06b6d4' },
    { label: 'Automate', icon: <Wand2 size={18} />, color: '#ec4899' },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40">
      {/* Gradient border top */}
      <div className="h-[1px]" style={{
        background: 'linear-gradient(90deg, transparent, rgba(0,240,255,0.15) 20%, rgba(0,240,255,0.25) 50%, rgba(0,240,255,0.15) 80%, transparent)'
      }} />

      <div className="backdrop-blur-xl bg-[#020617]/90 border-t border-white/[0.03]">
        <div className="max-w-[1600px] mx-auto px-6 py-3 flex items-center gap-2 overflow-x-auto jarvis-scroll">
          {/* Back button */}
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono text-white/30 hover:text-white/60 hover:bg-white/5 transition-all shrink-0"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Control Center</span>
          </Link>

          <div className="w-[1px] h-6 bg-white/5 mx-1 shrink-0" />

          {/* Action buttons */}
          {actions.map((action) => {
            const content = (
              <motion.button
                key={action.label}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={action.onClick}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono transition-all hover:bg-white/5 shrink-0 cursor-pointer group"
              >
                <span className="opacity-40 group-hover:opacity-80 transition-opacity" style={{ color: action.color }}>
                  {action.icon}
                </span>
                <span className="text-white/40 group-hover:text-white/70 transition-colors hidden sm:inline">
                  {action.label}
                </span>
              </motion.button>
            )

            if (action.href) {
              return (
                <Link key={action.label} href={action.href} className="contents">
                  {content}
                </Link>
              )
            }
            return <div key={action.label}>{content}</div>
          })}

          {/* Timestamp */}
          <div className="ml-auto text-[9px] font-mono text-white/10 shrink-0 hidden lg:block">
            // Z.E.U.S COMMAND v3.0
          </div>
        </div>
      </div>
    </div>
  )
}
