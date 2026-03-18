'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import ReactFlow, {
  Background,
  BackgroundVariant,
  MarkerType,
  type Node,
  type Edge,
} from 'reactflow'
import 'reactflow/dist/style.css'
import WorkflowNodeRenderer from './nodes/WorkflowNodeRenderer'
import { type Workflow, getNodeDefinition, INDUSTRIES } from './workflowTypes'

const nodeTypes = { zeus: WorkflowNodeRenderer }

type Campaign = {
  id: string; name: string; enrolled: number; contacted: number; replied: number
  interested: number; demo_booked: number; closed_won: number; closed_lost: number; dnc: number
  description?: string; type?: string; status?: string; channels?: string[]
  email_steps_count?: number; monthly_target?: number
  offer_price_min?: number; offer_price_max?: number
}

const TYPE_COLORS: Record<string, string> = {
  monetization: 'border-purple-500/40',
  'lead-gen': 'border-blue-500/40',
  leadgen: 'border-blue-500/40',
  drip: 'border-green-500/40',
  omnichannel: 'border-orange-500/40',
}

export function WorkflowList() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'draft' | 'paused'>('all')
  const [industryFilter, setIndustryFilter] = useState<string>('all')
  const [view, setView] = useState<'cards' | 'flows'>('flows')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [campRes, wfRes] = await Promise.all([
        fetch('/api/crm/campaigns'),
        fetch('/api/workflows'),
      ])
      const campData = await campRes.json()
      const wfData = await wfRes.json()
      if (campData.success) setCampaigns(campData.campaigns || [])
      if (wfData.success) setWorkflows(wfData.workflows || [])
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreateWorkflow = async (campaignId?: string) => {
    const campaign = campaignId ? campaigns.find(c => c.id === campaignId) : null
    const newWf: Workflow = {
      id: `wf-${Date.now()}`,
      name: campaign ? `${campaign.name} Workflow` : 'New Workflow',
      description: campaign?.description,
      status: 'draft',
      nodes: [],
      edges: [],
      campaignId: campaignId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    }

    // Auto-generate starter nodes for campaigns
    if (campaign) {
      const starterNodes = generateCampaignNodes(campaign)
      newWf.nodes = starterNodes.nodes
      newWf.edges = starterNodes.edges
    }

    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWf),
      })
      const data = await res.json()
      if (data.success) {
        window.location.href = `/crm/workflows/${newWf.id}`
      }
    } catch {}
  }

  const handleDuplicate = async (wf: Workflow) => {
    const duplicated: Workflow = {
      ...wf,
      id: `wf-${Date.now()}`,
      name: `${wf.name} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    }
    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(duplicated),
      })
      const data = await res.json()
      if (data.success) load()
    } catch {}
  }

  const handleArchive = async (wf: Workflow) => {
    try {
      await fetch(`/api/workflows/${wf.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...wf, status: 'archived', updatedAt: new Date().toISOString() }),
      })
      load()
    } catch {}
  }

  const handleDelete = async (wf: Workflow) => {
    if (!confirm(`Delete "${wf.name}"? This cannot be undone.`)) return
    try {
      await fetch(`/api/workflows/${wf.id}`, { method: 'DELETE' })
      load()
    } catch {}
  }

  const handleStatusToggle = async (wf: Workflow) => {
    const nextStatus = wf.status === 'draft' ? 'active' : wf.status === 'active' ? 'paused' : 'draft'
    try {
      await fetch(`/api/workflows/${wf.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...wf, status: nextStatus, updatedAt: new Date().toISOString() }),
      })
      load()
    } catch {}
  }

  let filtered = filter === 'all' ? workflows : workflows.filter(w => w.status === filter)
  if (industryFilter !== 'all') {
    filtered = filtered.filter(w => w.industry === industryFilter)
  }

  if (loading) {
    return <div className="flex items-center justify-center py-16 text-[#555] text-sm">Loading workflows...</div>
  }

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Workflows', value: workflows.length, color: 'text-[#e5e5e5]' },
          { label: 'Active', value: workflows.filter(w => w.status === 'active').length, color: 'text-green-400' },
          { label: 'Draft', value: workflows.filter(w => w.status === 'draft').length, color: 'text-amber-400' },
          { label: 'Live Campaigns', value: campaigns.filter(c => c.status === 'active').length, color: 'text-blue-400' },
        ].map(stat => (
          <div key={stat.label} className="ob-glass rounded-xl p-4">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-[#888] mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-[#111] rounded-lg p-1 border border-[#1e1e1e]">
            {(['all', 'active', 'draft', 'paused'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  filter === f ? 'ob-gradient-bg text-white' : 'text-[#888] hover:text-[#e5e5e5]'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex gap-0.5 bg-[#111] rounded-lg p-0.5 border border-[#1e1e1e] ml-2">
            <button
              onClick={() => setView('flows')}
              className={`px-2 py-1.5 rounded-md text-xs ${view === 'flows' ? 'bg-[#2a2a2a] text-[#e5e5e5]' : 'text-[#555]'}`}
              title="Flow view"
            >⊞</button>
            <button
              onClick={() => setView('cards')}
              className={`px-2 py-1.5 rounded-md text-xs ${view === 'cards' ? 'bg-[#2a2a2a] text-[#e5e5e5]' : 'text-[#555]'}`}
              title="Card view"
            >☰</button>
          </div>
        </div>

      {/* Industry filter tabs */}
      <div className="flex items-center gap-3">
        <div className="flex gap-1 overflow-x-auto pb-1" style={{ scrollbarWidth: 'thin' }}>
          <button
            onClick={() => setIndustryFilter('all')}
            className={`px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-all ${
              industryFilter === 'all' ? 'bg-[#2a2a2a] text-[#e5e5e5]' : 'text-[#555] hover:text-[#888]'
            }`}
          >
            All Industries
          </button>
          {INDUSTRIES.map(ind => (
            <button
              key={ind}
              onClick={() => setIndustryFilter(ind)}
              className={`px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-all ${
                industryFilter === ind ? 'bg-[#2a2a2a] text-[#e5e5e5]' : 'text-[#555] hover:text-[#888]'
              }`}
            >
              {ind.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

        <button
          onClick={() => handleCreateWorkflow()}
          className="px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 transition-colors"
        >
          + New Workflow
        </button>
      </div>

      {/* Campaign flows — show each campaign with its automation visualized */}
      {campaigns.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#e5e5e5]">Live Campaign Workflows</h2>
            <span className="text-xs text-[#555]">{campaigns.length} campaigns</span>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {campaigns.map(c => (
              <CampaignFlowCard
                key={c.id}
                campaign={c}
                workflow={workflows.find(w => w.campaignId === c.id)}
                onCreateWorkflow={() => handleCreateWorkflow(c.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Custom workflows (not campaign-linked) */}
      {filtered.filter(w => !w.campaignId).length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#e5e5e5]">Custom Workflows</h2>
          </div>
          <div className={view === 'flows' ? 'grid grid-cols-1 xl:grid-cols-2 gap-4' : 'space-y-2'}>
            {filtered.filter(w => !w.campaignId).map(wf => (
              view === 'flows'
                ? <WorkflowFlowCard key={wf.id} workflow={wf} onDuplicate={handleDuplicate} onArchive={handleArchive} onDelete={handleDelete} onStatusToggle={handleStatusToggle} />
                : <WorkflowListItem key={wf.id} workflow={wf} onDuplicate={handleDuplicate} onArchive={handleArchive} onDelete={handleDelete} onStatusToggle={handleStatusToggle} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {workflows.length === 0 && campaigns.length === 0 && (
        <div className="ob-glass rounded-xl p-12 text-center">
          <div className="text-5xl mb-4 opacity-30">⚡</div>
          <h3 className="text-sm font-semibold text-[#e5e5e5] mb-1">No workflows yet</h3>
          <p className="text-xs text-[#555] mb-4">Create your first automation workflow</p>
          <button
            onClick={() => handleCreateWorkflow()}
            className="px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg"
          >
            Create Workflow
          </button>
        </div>
      )}
    </div>
  )
}

// Mini flow visualization of a campaign
function CampaignFlowCard({ campaign, workflow, onCreateWorkflow }: {
  campaign: Campaign; workflow?: Workflow; onCreateWorkflow: () => void
}) {
  const borderClass = TYPE_COLORS[campaign.type || ''] || 'border-[#2a2a2a]'
  const generated = useMemo(() => generateCampaignNodes(campaign), [campaign])

  const flowNodes: Node[] = generated.nodes.map(n => ({
    id: n.id,
    type: 'zeus',
    position: n.position,
    data: { nodeType: n.type, label: n.label, config: n.config, configPreview: '' },
    draggable: false,
    selectable: false,
  }))

  const flowEdges: Edge[] = generated.edges.map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    animated: campaign.status === 'active',
    style: { stroke: '#333', strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#555', width: 12, height: 12 },
  }))

  const enrolled = campaign.enrolled || 0
  const wonPct = enrolled > 0 ? Math.round((campaign.closed_won / enrolled) * 100) : 0

  return (
    <div className={`ob-glass rounded-xl overflow-hidden border-l-2 ${borderClass} hover:border-[#333] transition-colors`}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1e1e1e] flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-xs font-semibold text-[#e5e5e5] truncate">{campaign.name}</h3>
          {campaign.status === 'active' && (
            <span className="flex items-center gap-1 text-[10px] text-green-400 flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />live
            </span>
          )}
          <span className="text-[10px] text-[#555] flex-shrink-0">{enrolled} enrolled</span>
          {wonPct > 0 && <span className="text-[10px] text-green-500 flex-shrink-0">{wonPct}% won</span>}
        </div>
        <a
          href={workflow ? `/crm/workflows/${workflow.id}` : '#'}
          onClick={(e) => { if (!workflow) { e.preventDefault(); onCreateWorkflow() }}}
          className="text-[10px] px-2 py-1 rounded-md bg-[#1a1a1a] text-[#888] hover:text-[#e5e5e5] hover:bg-[#2a2a2a] transition-colors"
        >
          {workflow ? 'Edit Flow' : '+ Create Flow'}
        </a>
      </div>

      {/* Mini flow */}
      <div className="h-[200px] bg-[#0a0a0a]">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          minZoom={0.3}
          maxZoom={1}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          proOptions={{ hideAttribution: true }}
          className="bg-[#0a0a0a]"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={0.5} color="#151515" />
        </ReactFlow>
      </div>

      {/* Channel badges */}
      {campaign.channels && campaign.channels.length > 0 && (
        <div className="px-4 py-2 border-t border-[#1e1e1e] flex items-center gap-1.5 flex-wrap">
          {campaign.channels.map(ch => (
            <span key={ch} className="px-1.5 py-0.5 rounded text-[9px] bg-[#1a1a1a] text-[#666]">{ch.replace(/_/g, ' ')}</span>
          ))}
          {campaign.email_steps_count != null && campaign.email_steps_count > 0 && (
            <span className="text-[9px] text-[#555]">{campaign.email_steps_count}-step sequence</span>
          )}
        </div>
      )}
    </div>
  )
}

function WorkflowFlowCard({ workflow, onDuplicate, onArchive, onDelete, onStatusToggle }: {
  workflow: Workflow
  onDuplicate?: (wf: Workflow) => void
  onArchive?: (wf: Workflow) => void
  onDelete?: (wf: Workflow) => void
  onStatusToggle?: (wf: Workflow) => void
}) {
  const flowNodes: Node[] = workflow.nodes.map(n => ({
    id: n.id,
    type: 'zeus',
    position: n.position,
    data: { nodeType: n.type, label: n.label, config: n.config, configPreview: '' },
    draggable: false,
    selectable: false,
  }))

  const flowEdges: Edge[] = workflow.edges.map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    animated: workflow.status === 'active',
    style: { stroke: '#333', strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#555', width: 12, height: 12 },
  }))

  return (
    <div className="ob-glass rounded-xl overflow-hidden hover:border-[#333] transition-colors">
      <div className="px-4 py-3 border-b border-[#1e1e1e] flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-xs font-semibold text-[#e5e5e5] truncate">{workflow.name}</h3>
          <button
            onClick={(e) => { e.preventDefault(); onStatusToggle?.(workflow) }}
            className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer hover:opacity-80 ${
              workflow.status === 'active' ? 'bg-green-900/30 text-green-400' :
              workflow.status === 'paused' ? 'bg-amber-900/30 text-amber-400' :
              'bg-[#222] text-[#666]'
            }`}
            title="Click to toggle status"
          >
            {workflow.status}
          </button>
          {workflow.industry && (
            <span className="px-1.5 py-0.5 rounded text-[9px] bg-purple-900/20 text-purple-400 border border-purple-500/20">
              {workflow.industry.replace(/-/g, ' ')}
            </span>
          )}
          <span className="text-[10px] text-[#555]">{workflow.nodes.length} nodes</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <a
            href={`/crm/workflows/${workflow.id}`}
            className="text-[10px] px-2 py-1 rounded-md bg-[#1a1a1a] text-[#888] hover:text-[#e5e5e5] hover:bg-[#2a2a2a] transition-colors"
          >
            Edit
          </a>
          <button
            onClick={() => onDuplicate?.(workflow)}
            className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-[#e5e5e5] hover:bg-[#1a1a1a] transition-colors"
            title="Duplicate"
          >
            ⧉
          </button>
          <button
            onClick={() => onArchive?.(workflow)}
            className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-amber-400 hover:bg-[#1a1a1a] transition-colors"
            title="Archive"
          >
            ⌂
          </button>
          <button
            onClick={() => onDelete?.(workflow)}
            className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-red-400 hover:bg-[#1a1a1a] transition-colors"
            title="Delete"
          >
            ✕
          </button>
        </div>
      </div>
      <div className="h-[180px] bg-[#0a0a0a]">
        {flowNodes.length > 0 ? (
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            panOnDrag={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            proOptions={{ hideAttribution: true }}
            className="bg-[#0a0a0a]"
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={0.5} color="#151515" />
          </ReactFlow>
        ) : (
          <div className="h-full flex items-center justify-center text-[#333] text-xs">Empty workflow</div>
        )}
      </div>
    </div>
  )
}

function WorkflowListItem({ workflow, onDuplicate, onArchive, onDelete, onStatusToggle }: {
  workflow: Workflow
  onDuplicate?: (wf: Workflow) => void
  onArchive?: (wf: Workflow) => void
  onDelete?: (wf: Workflow) => void
  onStatusToggle?: (wf: Workflow) => void
}) {
  return (
    <div className="ob-glass rounded-xl p-4 flex items-center justify-between hover:border-[#333] transition-colors">
      <a href={`/crm/workflows/${workflow.id}`} className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg ob-gradient-bg flex items-center justify-center text-white text-sm flex-shrink-0">⚡</div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold text-[#e5e5e5] truncate">{workflow.name}</h3>
            {workflow.industry && (
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-purple-900/20 text-purple-400 border border-purple-500/20 flex-shrink-0">
                {workflow.industry.replace(/-/g, ' ')}
              </span>
            )}
          </div>
          <p className="text-[10px] text-[#555]">{workflow.nodes.length} nodes · v{workflow.version} · Updated {new Date(workflow.updatedAt).toLocaleDateString()}</p>
        </div>
      </a>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => onStatusToggle?.(workflow)}
          className={`px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer hover:opacity-80 ${
            workflow.status === 'active' ? 'bg-green-900/30 text-green-400' :
            workflow.status === 'paused' ? 'bg-amber-900/30 text-amber-400' :
            'bg-[#222] text-[#666]'
          }`}
          title="Click to toggle status"
        >
          {workflow.status}
        </button>
        <button onClick={() => onDuplicate?.(workflow)} className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-[#e5e5e5] hover:bg-[#1a1a1a] transition-colors" title="Duplicate">⧉</button>
        <button onClick={() => onArchive?.(workflow)} className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-amber-400 hover:bg-[#1a1a1a] transition-colors" title="Archive">⌂</button>
        <button onClick={() => onDelete?.(workflow)} className="text-[10px] px-1.5 py-1 rounded-md text-[#555] hover:text-red-400 hover:bg-[#1a1a1a] transition-colors" title="Delete">✕</button>
      </div>
    </div>
  )
}

// Generate visual nodes from campaign data to show its automation flow
function generateCampaignNodes(campaign: Campaign): { nodes: any[]; edges: any[] } {
  const nodes: any[] = []
  const edges: any[] = []
  let y = 0
  const x = 0
  const yStep = 120
  const xOffset = 240

  // Trigger node
  nodes.push({
    id: `${campaign.id}-trigger`,
    type: 'trigger_new_lead',
    label: 'New Lead',
    config: { source: 'any' },
    position: { x, y },
  })

  // Enrich / Score
  y += yStep
  nodes.push({
    id: `${campaign.id}-enrich`,
    type: 'data_enrich',
    label: 'Enrich Lead',
    config: { sources: 'all' },
    position: { x, y },
  })
  edges.push({ id: `${campaign.id}-e1`, source: `${campaign.id}-trigger`, target: `${campaign.id}-enrich` })

  // Score
  y += yStep
  nodes.push({
    id: `${campaign.id}-score`,
    type: 'ai_score_lead',
    label: 'Score Lead',
    config: { model: 'default', threshold: 80 },
    position: { x, y },
  })
  edges.push({ id: `${campaign.id}-e2`, source: `${campaign.id}-enrich`, target: `${campaign.id}-score` })

  // Branch: hot vs warm
  y += yStep
  nodes.push({
    id: `${campaign.id}-branch`,
    type: 'logic_if_else',
    label: 'Score > 80?',
    config: { field: 'score', operator: 'gt', value: '80' },
    position: { x, y },
  })
  edges.push({ id: `${campaign.id}-e3`, source: `${campaign.id}-score`, target: `${campaign.id}-branch` })

  // Hot path — channels
  const channels = campaign.channels || ['cold_email']
  if (channels.includes('cold_email') || channels.includes('email')) {
    y += yStep
    nodes.push({
      id: `${campaign.id}-email`,
      type: 'send_email',
      label: 'Send Email',
      config: { to: '{{email}}', subject: 'Re: {{company}}' },
      position: { x: x + xOffset, y: y - yStep + 20 },
    })
    edges.push({ id: `${campaign.id}-e4`, source: `${campaign.id}-branch`, target: `${campaign.id}-email`, sourceHandle: 'true' })
  }

  if (channels.includes('sms')) {
    nodes.push({
      id: `${campaign.id}-sms`,
      type: 'send_sms',
      label: 'Send SMS',
      config: { to: '{{phone}}' },
      position: { x: x - xOffset, y: y - yStep + 20 },
    })
    edges.push({ id: `${campaign.id}-e5`, source: `${campaign.id}-branch`, target: `${campaign.id}-sms`, sourceHandle: 'false' })
  } else {
    // Default cold path: delay + follow up
    nodes.push({
      id: `${campaign.id}-delay`,
      type: 'delay',
      label: 'Wait 2 Days',
      config: { amount: 2, unit: 'days' },
      position: { x: x - xOffset, y: y - yStep + 20 },
    })
    edges.push({ id: `${campaign.id}-e5`, source: `${campaign.id}-branch`, target: `${campaign.id}-delay`, sourceHandle: 'false' })
  }

  // Move stage
  y += yStep
  nodes.push({
    id: `${campaign.id}-stage`,
    type: 'crm_move_stage',
    label: 'Move to Contacted',
    config: { stage: 'contacted' },
    position: { x, y },
  })

  // Connect email/sms outputs to stage
  const lastHotNode = `${campaign.id}-email`
  const lastColdNode = channels.includes('sms') ? `${campaign.id}-sms` : `${campaign.id}-delay`
  if (nodes.find(n => n.id === lastHotNode)) {
    edges.push({ id: `${campaign.id}-e6`, source: lastHotNode, target: `${campaign.id}-stage` })
  }
  edges.push({ id: `${campaign.id}-e7`, source: lastColdNode, target: `${campaign.id}-stage` })

  return { nodes, edges }
}
