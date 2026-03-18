'use client'

import { useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, XCircle, Loader, ArrowRight, Zap } from 'lucide-react'

interface FeedEntry {
  id: string
  type: 'command' | 'routing' | 'tool' | 'api' | 'complete' | 'error'
  message: string
  timestamp: string
  status?: 'success' | 'failed' | 'active' | 'pending'
}

interface QueueStatus {
  waiting: number
  active: number
  failed: number
  completed: number
}

interface WorkflowFeedProps {
  entries: FeedEntry[]
  queue?: QueueStatus
}

const TYPE_ICON: Record<string, React.ReactNode> = {
  command:  <Zap size={10} className="text-cyan-400" />,
  routing:  <ArrowRight size={10} className="text-blue-400" />,
  tool:     <Zap size={10} className="text-violet-400" />,
  api:      <ArrowRight size={10} className="text-amber-400" />,
  complete: <CheckCircle size={10} className="text-emerald-400" />,
  error:    <XCircle size={10} className="text-red-400" />,
}

const STATUS_DOT: Record<string, string> = {
  success: 'bg-emerald-400',
  failed:  'bg-red-400',
  active:  'bg-cyan-400 animate-pulse',
  pending: 'bg-white/20',
}

export default function WorkflowFeed({ entries, queue }: WorkflowFeedProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [entries.length])

  return (
    <div className="jarvis-glass p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs font-mono tracking-widest text-white/30 uppercase">Workflow Activity</div>
        {queue && (
          <div className="flex items-center gap-3 text-[9px] font-mono">
            <span className="text-emerald-400/60">{queue.completed} done</span>
            <span className="text-cyan-400/60">{queue.active} active</span>
            <span className="text-amber-400/60">{queue.waiting} queued</span>
            {queue.failed > 0 && <span className="text-red-400/60">{queue.failed} failed</span>}
          </div>
        )}
      </div>

      {/* Feed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto jarvis-scroll space-y-1.5 max-h-[450px] relative"
      >
        {/* Top fade */}
        <div className="sticky top-0 h-4 bg-gradient-to-b from-[#020617] to-transparent z-10 -mb-4" />

        <AnimatePresence initial={false}>
          {entries.length === 0 ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-[11px] text-white/15 font-mono">Awaiting commands...</div>
            </div>
          ) : (
            entries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2.5 py-2 group"
              >
                {/* Timeline dot */}
                <div className="flex flex-col items-center pt-0.5 shrink-0">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${STATUS_DOT[entry.status || 'pending']}`} />
                  <div className="w-[1px] h-full bg-white/5 mt-0.5" />
                </div>

                {/* Icon */}
                <div className="shrink-0 pt-0.5">
                  {TYPE_ICON[entry.type] || TYPE_ICON.command}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white/60 font-mono truncate group-hover:text-white/80 transition-colors">
                    {entry.message}
                  </div>
                </div>

                {/* Timestamp */}
                <div className="text-[9px] text-white/15 font-mono shrink-0 pt-0.5">
                  {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </div>

                {/* Status icon */}
                <div className="shrink-0 pt-0.5">
                  {entry.status === 'active' && <Loader size={10} className="text-cyan-400 animate-spin" />}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
