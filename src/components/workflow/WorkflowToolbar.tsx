'use client'

import { type Workflow, INDUSTRIES } from './workflowTypes'

interface WorkflowToolbarProps {
  workflow: Workflow
  onNameChange: (name: string) => void
  onSave: () => void
  onPublish: () => void
  onTest: () => void
  onStatusChange: (status: Workflow['status']) => void
  onTogglePalette: () => void
  onFitView: () => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  isDirty: boolean
  saving: boolean
  showPalette: boolean
  onIndustryChange?: (industry: string) => void
  onValidate?: () => void
  onDeploy?: () => void
  validationErrors?: number
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-[#333] text-[#888]',
  active: 'bg-green-900/40 text-green-400 border-green-500/30',
  paused: 'bg-amber-900/40 text-amber-400 border-amber-500/30',
  archived: 'bg-[#222] text-[#555]',
}

export function WorkflowToolbar({
  workflow, onNameChange, onSave, onPublish, onTest, onStatusChange,
  onTogglePalette, onFitView, onUndo, onRedo, canUndo, canRedo,
  isDirty, saving, showPalette, onIndustryChange, onValidate, onDeploy, validationErrors,
}: WorkflowToolbarProps) {
  return (
    <div className="h-12 bg-[#111] border-b border-[#1e1e1e] flex items-center px-3 gap-2 flex-shrink-0">
      {/* Left: palette toggle + workflow name */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <button
          onClick={onTogglePalette}
          className={`p-1.5 rounded-lg text-xs transition-colors ${
            showPalette ? 'bg-[#2a2a2a] text-[#e5e5e5]' : 'text-[#888] hover:text-[#e5e5e5] hover:bg-[#1a1a1a]'
          }`}
          title="Toggle node palette"
        >
          ☰
        </button>

        <input
          type="text"
          value={workflow.name}
          onChange={(e) => onNameChange(e.target.value)}
          className="bg-transparent text-sm font-semibold text-[#e5e5e5] border-none outline-none min-w-[200px] max-w-[400px] hover:bg-[#1a1a1a] focus:bg-[#1a1a1a] px-2 py-1 rounded-lg transition-colors"
          placeholder="Workflow name..."
        />

        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_COLORS[workflow.status]}`}>
          {workflow.status}
        </span>

        {isDirty && <span className="w-2 h-2 rounded-full bg-amber-500" title="Unsaved changes" />}

        {/* Industry selector */}
        {onIndustryChange && (
          <select
            value={workflow.industry || ''}
            onChange={(e) => onIndustryChange(e.target.value)}
            className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-2 py-1 text-[10px] text-[#888] focus:outline-none cursor-pointer ml-1"
          >
            <option value="">All Industries</option>
            {INDUSTRIES.map(ind => (
              <option key={ind} value={ind}>{ind.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        )}
      </div>

      {/* Center: canvas controls */}
      <div className="flex items-center gap-1 bg-[#0a0a0a] rounded-lg p-0.5 border border-[#1e1e1e]">
        <ToolbarBtn onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">↩</ToolbarBtn>
        <ToolbarBtn onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">↪</ToolbarBtn>
        <div className="w-px h-4 bg-[#2a2a2a] mx-0.5" />
        <ToolbarBtn onClick={onFitView} title="Fit view">⊞</ToolbarBtn>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        {/* Validate button */}
        {onValidate && (
          <button
            onClick={onValidate}
            className="relative px-3 py-1.5 bg-[#1a1a1a] text-[#e5e5e5] text-xs font-medium rounded-lg hover:bg-[#2a2a2a] border border-[#2a2a2a] transition-colors"
          >
            Validate
            {validationErrors != null && validationErrors > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full">
                {validationErrors}
              </span>
            )}
          </button>
        )}

        <button
          onClick={onTest}
          className="px-3 py-1.5 bg-[#1a1a1a] text-[#e5e5e5] text-xs font-medium rounded-lg hover:bg-[#2a2a2a] border border-[#2a2a2a] transition-colors"
        >
          Test
        </button>

        <button
          onClick={onSave}
          disabled={saving || !isDirty}
          className="px-3 py-1.5 bg-[#1a1a1a] text-[#e5e5e5] text-xs font-medium rounded-lg hover:bg-[#2a2a2a] border border-[#2a2a2a] transition-colors disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>

        {/* Deploy button (validates first) */}
        {onDeploy && (
          <button
            onClick={onDeploy}
            className="px-3 py-1.5 bg-green-900/40 text-green-400 text-xs font-medium rounded-lg hover:bg-green-900/60 border border-green-500/30 transition-colors"
          >
            Deploy
          </button>
        )}

        <button
          onClick={onPublish}
          className="px-3 py-1.5 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 transition-colors"
        >
          {workflow.status === 'active' ? 'Republish' : 'Publish'}
        </button>

        <select
          value={workflow.status}
          onChange={(e) => onStatusChange(e.target.value as Workflow['status'])}
          className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-2 py-1.5 text-[10px] text-[#888] focus:outline-none cursor-pointer"
        >
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="archived">Archived</option>
        </select>
      </div>
    </div>
  )
}

function ToolbarBtn({ onClick, disabled, title, children }: {
  onClick: () => void; disabled?: boolean; title: string; children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="w-7 h-7 flex items-center justify-center rounded-md text-xs text-[#888] hover:text-[#e5e5e5] hover:bg-[#1a1a1a] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  )
}
