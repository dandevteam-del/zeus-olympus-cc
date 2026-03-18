'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, ChevronDown, ChevronUp, Rocket, BookOpen } from 'lucide-react'

export interface SkillItem {
  id: string
  name: string
  category: string
  status: 'active' | 'draft' | 'disabled'
  description?: string
}

interface SkillsVaultProps {
  skills: SkillItem[]
  onLaunch?: (skillId: string) => void
}

export default function SkillsVault({ skills, onLaunch }: SkillsVaultProps) {
  const [expanded, setExpanded] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'draft'>('all')

  const filtered = skills.filter(s => {
    if (filter !== 'all' && s.status !== filter) return false
    if (search && !s.name.toLowerCase().includes(search.toLowerCase()) && !s.category.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const categories = [...new Set(skills.map(s => s.category))].sort()

  return (
    <div className="jarvis-glass overflow-hidden">
      {/* Toggle header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2">
          <BookOpen size={14} className="text-violet-400/60" />
          <span className="text-[10px] font-mono tracking-widest text-white/30 uppercase">Memory & Skills Vault</span>
          <span className="text-[10px] font-mono text-cyan-400/40">{skills.length} skills</span>
        </div>
        {expanded ? <ChevronUp size={14} className="text-white/20" /> : <ChevronDown size={14} className="text-white/20" />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3">
              {/* Search + filters */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/20" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search skills..."
                    className="w-full pl-7 pr-3 py-1.5 text-[11px] font-mono bg-white/5 border border-white/5 rounded-md text-white/70 placeholder:text-white/15 outline-none focus:border-cyan-500/30"
                  />
                </div>
                <div className="flex gap-1">
                  {(['all', 'active', 'draft'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-2 py-1 text-[9px] font-mono uppercase rounded cursor-pointer transition-colors
                        ${filter === f ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20' : 'text-white/25 hover:text-white/40'}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories */}
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {categories.slice(0, 10).map(cat => (
                    <span
                      key={cat}
                      className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-white/20 cursor-pointer hover:text-cyan-400/60 hover:bg-cyan-500/5 transition-colors"
                      onClick={() => setSearch(cat)}
                    >
                      {cat}
                    </span>
                  ))}
                  {categories.length > 10 && (
                    <span className="text-[9px] font-mono text-white/15">+{categories.length - 10} more</span>
                  )}
                </div>
              )}

              {/* Skills grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 max-h-[200px] overflow-y-auto jarvis-scroll">
                {filtered.slice(0, 24).map(skill => (
                  <div
                    key={skill.id}
                    className="flex items-center justify-between gap-1 p-2 rounded-lg bg-white/[0.02] border border-white/5 hover:border-cyan-500/15 transition-colors group"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] text-white/60 truncate">{skill.name}</div>
                      <div className="text-[8px] text-white/15 font-mono">{skill.category}</div>
                    </div>
                    <button
                      onClick={() => onLaunch?.(skill.id)}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Rocket size={10} className="text-cyan-400/60" />
                    </button>
                  </div>
                ))}
              </div>

              {filtered.length > 24 && (
                <div className="text-[10px] text-white/15 font-mono text-center">
                  Showing 24 of {filtered.length} skills
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
