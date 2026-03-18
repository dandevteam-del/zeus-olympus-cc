'use client'

import { useState, DragEvent } from 'react'
import { NODE_CATALOG, CATEGORY_META, type NodeCategory, type NodeDefinition } from './workflowTypes'

interface WorkflowNodePaletteProps {
  onClose?: () => void
}

export function WorkflowNodePalette({ onClose }: WorkflowNodePaletteProps) {
  const [search, setSearch] = useState('')
  const [expandedCategory, setExpandedCategory] = useState<NodeCategory | null>('triggers')

  const categories = Object.keys(CATEGORY_META) as NodeCategory[]

  const filteredNodes = search
    ? NODE_CATALOG.filter(n =>
        n.label.toLowerCase().includes(search.toLowerCase()) ||
        n.description.toLowerCase().includes(search.toLowerCase()) ||
        n.category.toLowerCase().includes(search.toLowerCase())
      )
    : null

  function onDragStart(event: DragEvent, nodeDef: NodeDefinition) {
    event.dataTransfer.setData('application/zeusnode', JSON.stringify({
      type: nodeDef.type,
      label: nodeDef.label,
      config: { ...nodeDef.defaultConfig },
    }))
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="w-64 bg-[#111] border-r border-[#1e1e1e] flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-[#1e1e1e] flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-[#e5e5e5] uppercase tracking-wider">Node Library</h3>
          {onClose && (
            <button onClick={onClose} className="text-[#555] hover:text-[#e5e5e5] text-sm">✕</button>
          )}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search nodes..."
          className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-1.5 text-xs text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-[#3d7eff]/50 focus:ring-1 focus:ring-[#3d7eff]/20"
        />
      </div>

      {/* Node list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden" style={{ scrollbarWidth: 'thin', scrollbarColor: '#333 transparent' }}>
        {filteredNodes ? (
          /* Search results */
          <div className="p-2 space-y-1">
            {filteredNodes.length === 0 && (
              <p className="text-xs text-[#555] p-2 text-center">No nodes found</p>
            )}
            {filteredNodes.map(node => (
              <NodeItem key={node.type} node={node} onDragStart={onDragStart} />
            ))}
          </div>
        ) : (
          /* Category view */
          <div className="py-1">
            {categories.map(cat => {
              const meta = CATEGORY_META[cat]
              const nodes = NODE_CATALOG.filter(n => n.category === cat)
              const isExpanded = expandedCategory === cat
              return (
                <div key={cat}>
                  <button
                    onClick={() => setExpandedCategory(isExpanded ? null : cat)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-[#1a1a1a] transition-colors"
                  >
                    <span className="text-sm">{meta.icon}</span>
                    <span className="font-medium text-[#e5e5e5] flex-1 text-left">{meta.label}</span>
                    <span className="text-[#555] text-[10px]">{nodes.length}</span>
                    <span className={`text-[#555] text-[10px] transition-transform ${isExpanded ? 'rotate-90' : ''}`}>▶</span>
                  </button>
                  {isExpanded && (
                    <div className="pb-1 space-y-0.5 px-1">
                      {nodes.map(node => (
                        <NodeItem key={node.type} node={node} onDragStart={onDragStart} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Quick templates */}
      <div className="p-3 border-t border-[#1e1e1e] flex-shrink-0">
        <h4 className="text-[10px] font-bold text-[#555] uppercase tracking-wider mb-2">Quick Templates</h4>
        <div className="space-y-1">
          {[
            { label: 'Lead Nurture', icon: '🌱' },
            { label: 'Missed Call Recovery', icon: '📞' },
            { label: 'Appointment Reminder', icon: '📅' },
            { label: 'Follow-Up Sequence', icon: '🔄' },
          ].map(t => (
            <button
              key={t.label}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] text-[#888] hover:bg-[#1a1a1a] hover:text-[#e5e5e5] transition-colors text-left"
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function NodeItem({ node, onDragStart }: { node: NodeDefinition; onDragStart: (e: DragEvent, n: NodeDefinition) => void }) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, node)}
      className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing hover:bg-[#1a1a1a] transition-colors group mx-1"
    >
      <span
        className="w-6 h-6 rounded-md flex items-center justify-center text-xs flex-shrink-0"
        style={{ backgroundColor: node.color + '20', color: node.color }}
      >
        {node.icon}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-[11px] font-medium text-[#ccc] group-hover:text-[#e5e5e5] truncate">{node.label}</div>
        <div className="text-[9px] text-[#555] group-hover:text-[#888] truncate">{node.description}</div>
      </div>
    </div>
  )
}
