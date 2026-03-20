'use client'

import { useCallback, useRef, useState, useEffect, DragEvent } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type ReactFlowInstance,
  MarkerType,
  Panel,
  BackgroundVariant,
} from 'reactflow'
import 'reactflow/dist/style.css'
import WorkflowNodeRenderer from './nodes/WorkflowNodeRenderer'
import { WorkflowNodePalette } from './WorkflowNodePalette'
import { WorkflowInspector } from './WorkflowInspector'
import { WorkflowToolbar } from './WorkflowToolbar'
import { type Workflow, getNodeDefinition } from './workflowTypes'
import { WorkflowValidator, validateWorkflow } from './WorkflowValidator'

// Industry-specific default templates for email, SMS, and AI nodes.
// Used to cascade template changes when the industry selector changes.
// User-customized templates are detected by comparing against these defaults —
// if a node's content still matches the previous industry's default it is updated.
const INDUSTRY_TEMPLATES: Record<string, {
  email_subject: string
  email_body: string
  sms_message: string
  ai_prompt_context: string
}> = {
  roofing: {
    email_subject: 'Protect Your Roof Before It\'s Too Late',
    email_body: 'Hi {{first_name}},\n\nStorm season is here and homes in your area have seen significant damage. Our roofing team can offer a free inspection and same-week repairs.\n\nWould you like to schedule a quick assessment?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, roof issues getting worse? We help homeowners in your area with fast, affordable repairs. Free inspection this week — interested?',
    ai_prompt_context: 'roofing company outreach, storm damage, free inspection, fast repairs',
  },
  hvac: {
    email_subject: 'Is Your HVAC Ready for the Season?',
    email_body: 'Hi {{first_name}},\n\nWith peak season approaching, the last thing you want is an HVAC breakdown. {{company}} offers fast tune-ups and emergency service so you\'re never left in the heat or cold.\n\nCan I schedule a maintenance check for you?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, is your HVAC ready for the season? We offer same-day tune-ups and emergency service. Want to lock in a slot this week?',
    ai_prompt_context: 'HVAC company outreach, seasonal maintenance, emergency service, tune-up',
  },
  dental: {
    email_subject: 'Your Smile Deserves the Best Care',
    email_body: 'Hi {{first_name}},\n\nAt {{company}} we make quality dental care simple and stress-free. Whether it\'s a routine cleaning or cosmetic work, our team is ready to help.\n\nAre you due for a check-up? We have openings this week.\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, it\'s been a while! {{company}} has openings this week for cleanings & check-ups. Want to grab a slot?',
    ai_prompt_context: 'dental practice outreach, routine cleaning, cosmetic dentistry, appointments',
  },
  insurance: {
    email_subject: 'Are You Overpaying for Insurance?',
    email_body: 'Hi {{first_name}},\n\nMost people overpay for coverage they don\'t need. Our team at {{company}} can review your current policy in 10 minutes and find you a better rate.\n\nWould you be open to a quick no-obligation review?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, quick question — when did you last shop your insurance rates? We help people like you save an average of $600/yr. Worth a 10-min chat?',
    ai_prompt_context: 'insurance agency outreach, policy review, rate comparison, savings',
  },
  'real-estate': {
    email_subject: 'Homes in Your Area Are Selling Fast',
    email_body: 'Hi {{first_name}},\n\nThe market in your neighborhood is moving quickly. If you\'ve been thinking about selling or buying, now might be the best time.\n\nI\'d love to share a free market analysis for your area. Interested?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, homes near you are selling in under 2 weeks. Thinking about making a move? Happy to send a free market report — want one?',
    ai_prompt_context: 'real estate agent outreach, market analysis, buying selling, local market',
  },
  legal: {
    email_subject: 'Get the Legal Protection You Deserve',
    email_body: 'Hi {{first_name}},\n\nDealing with a legal issue alone can be costly. Our team at {{company}} specializes in getting clients the best outcomes — fast and affordably.\n\nCan I offer a free 15-minute consultation to understand your situation?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, legal matters can get complicated fast. {{company}} offers free consultations. Would a 15-min call help you understand your options?',
    ai_prompt_context: 'law firm outreach, free consultation, legal representation, affordable',
  },
  plumbing: {
    email_subject: 'Fast Plumbing Fixes — No Waiting Around',
    email_body: 'Hi {{first_name}},\n\nPlumbing problems don\'t wait. {{company}} offers same-day service for leaks, clogs, and emergencies — with upfront pricing and no surprises.\n\nDo you have any plumbing issues you\'ve been putting off?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, dealing with a plumbing issue? {{company}} does same-day repairs with upfront pricing. Can we help?',
    ai_prompt_context: 'plumbing company outreach, same-day service, leaks, emergency repairs',
  },
  'auto-body': {
    email_subject: 'Get Your Vehicle Looking Brand New Again',
    email_body: 'Hi {{first_name}},\n\nDents, scratches, and paint chips can hurt your vehicle\'s value. At {{company}} we provide fast, quality auto body repairs that restore your car to showroom condition.\n\nInterested in a free estimate?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, have any dents or scratches you want gone? {{company}} offers free estimates and fast turnaround. Interested?',
    ai_prompt_context: 'auto body shop outreach, free estimate, dent repair, paint correction',
  },
  barbershops: {
    email_subject: 'Your Next Cut Is Waiting — Book Now',
    email_body: 'Hi {{first_name}},\n\nFresh cuts shouldn\'t be hard to get. {{company}} has open appointments this week and we make booking easy.\n\nReady to lock in your slot?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hey {{first_name}}! {{company}} has open slots this week. Book your cut before they fill up — reply YES to reserve your spot.',
    ai_prompt_context: 'barbershop outreach, booking appointments, haircut, local shop',
  },
  restaurants: {
    email_subject: 'A Table Is Waiting for You',
    email_body: 'Hi {{first_name}},\n\nWe\'d love to see you at {{company}} again. We have new menu items and prime reservation slots available this week.\n\nShall I hold a table for you?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hey {{first_name}}, miss you at {{company}}! New dishes on the menu this week. Want us to hold a table?',
    ai_prompt_context: 'restaurant outreach, reservations, new menu, dining experience',
  },
  'med-spas': {
    email_subject: 'Look and Feel Your Best — Exclusive Offer Inside',
    email_body: 'Hi {{first_name}},\n\nThere\'s no better time to invest in yourself. {{company}} is offering exclusive pricing on our most popular treatments this month.\n\nWould you like to book a complimentary consultation?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, {{company}} has exclusive treatment pricing this month. Interested in a free consult to find the best options for you?',
    ai_prompt_context: 'med spa outreach, cosmetic treatments, botox filler, free consultation',
  },
  contractors: {
    email_subject: 'Quality Construction — On Time and On Budget',
    email_body: 'Hi {{first_name}},\n\nEvery project at {{company}} is backed by a workmanship guarantee. From renovations to new builds, we deliver on time and on budget.\n\nCan I provide a free project estimate?\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, have a construction or renovation project coming up? {{company}} offers free estimates with a workmanship guarantee. Interested?',
    ai_prompt_context: 'contractor outreach, renovation construction, free estimate, workmanship guarantee',
  },
  dispensary: {
    email_subject: 'Your Wellness Journey Starts Here',
    email_body: 'Hi {{first_name}},\n\n{{company}} is here to support your wellness with quality products and knowledgeable staff. Whether you\'re new or a regular, we have something special for you.\n\nFirst-time customer discount available — stop by or shop online.\n\nBest,\n{{sender_name}}',
    sms_message: 'Hi {{first_name}}, {{company}} has new products in stock + a first-time customer discount. Come check us out or shop online!',
    ai_prompt_context: 'dispensary outreach, wellness products, first-time discount, quality cannabis',
  },
}

const nodeTypes = {
  zeus: WorkflowNodeRenderer,
}

const defaultEdgeOptions = {
  type: 'smoothstep',
  animated: true,
  style: { stroke: '#333', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#555', width: 16, height: 16 },
}

interface WorkflowCanvasProps {
  workflow: Workflow
  onSave: (workflow: Workflow) => void
  saving: boolean
  onSaveAs?: (workflow: Workflow) => void
}

// History for undo/redo
interface HistoryEntry {
  nodes: Node[]
  edges: Edge[]
}

export function WorkflowCanvas({ workflow, onSave, saving, onSaveAs }: WorkflowCanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    workflow.nodes.map(n => ({
      id: n.id,
      type: 'zeus',
      position: n.position,
      data: {
        nodeType: n.type,
        label: n.label,
        config: n.config,
        configPreview: '',
      },
    }))
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    workflow.edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle,
      targetHandle: e.targetHandle,
      label: e.label,
      ...defaultEdgeOptions,
    }))
  )

  const [showPalette, setShowPalette] = useState(true)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)
  const [showValidator, setShowValidator] = useState(false)
  const [validationErrors, setValidationErrors] = useState<number>(0)
  const [workflowMeta, setWorkflowMeta] = useState({
    name: workflow.name,
    status: workflow.status,
    description: workflow.description,
    industry: workflow.industry || '',
  })
  const [isDirty, setIsDirty] = useState(false)
  const [deployMsg, setDeployMsg] = useState<string | null>(null)

  // Undo/redo
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const isUndoRedoRef = useRef(false)

  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null)

  // Track dirty
  useEffect(() => {
    setIsDirty(true)
  }, [nodes, edges, workflowMeta.name, workflowMeta.status])

  // Push history on node/edge change
  useEffect(() => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false
      return
    }
    const entry = { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }
    setHistory(prev => [...prev.slice(0, historyIndex + 1), entry].slice(-50))
    setHistoryIndex(prev => prev + 1)
  }, [nodes.length, edges.length])

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({
      ...params,
      ...defaultEdgeOptions,
      id: `e-${params.source}-${params.target}-${Date.now()}`,
    }, eds))
  }, [setEdges])

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback((event: DragEvent) => {
    event.preventDefault()
    const data = event.dataTransfer.getData('application/zeusnode')
    if (!data || !reactFlowInstance || !reactFlowWrapper.current) return

    const parsed = JSON.parse(data)
    const bounds = reactFlowWrapper.current.getBoundingClientRect()
    const position = reactFlowInstance.screenToFlowPosition({
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    })

    const newNode: Node = {
      id: `node-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type: 'zeus',
      position,
      data: {
        nodeType: parsed.type,
        label: parsed.label,
        config: parsed.config || {},
        configPreview: '',
      },
    }

    setNodes((nds) => [...nds, newNode])
  }, [reactFlowInstance, setNodes])

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNode(node)
  }, [])

  const onPaneClick = useCallback(() => {
    setSelectedNode(null)
  }, [])

  const handleUpdateNode = useCallback((nodeId: string, data: any) => {
    setNodes((nds) => nds.map(n => n.id === nodeId ? { ...n, data } : n))
    setSelectedNode(prev => prev?.id === nodeId ? { ...prev, data } : prev)
  }, [setNodes])

  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter(n => n.id !== nodeId))
    setEdges((eds) => eds.filter(e => e.source !== nodeId && e.target !== nodeId))
    setSelectedNode(null)
  }, [setNodes, setEdges])

  const buildCurrentWorkflow = useCallback((): Workflow => ({
    ...workflow,
    name: workflowMeta.name,
    status: workflowMeta.status as Workflow['status'],
    description: workflowMeta.description,
    industry: workflowMeta.industry || undefined,
    nodes: nodes.map(n => ({
      id: n.id,
      type: n.data.nodeType,
      label: n.data.label,
      config: n.data.config || {},
      position: n.position,
    })),
    edges: edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle || undefined,
      targetHandle: e.targetHandle || undefined,
      label: e.label as string | undefined,
    })),
    updatedAt: new Date().toISOString(),
    version: workflow.version + 1,
  }), [workflow, nodes, edges, workflowMeta])

  // Cascades industry template changes to all relevant nodes.
  // Only auto-generated templates are updated — user-customized content is preserved.
  // Detection: if a node's content still matches the previous industry's default,
  // it is considered auto-generated and will be updated.
  const handleIndustryChange = useCallback((newIndustry: string) => {
    const prevIndustry = workflowMeta.industry
    const oldTemplates = prevIndustry ? INDUSTRY_TEMPLATES[prevIndustry] : null
    const newTemplates = newIndustry ? INDUSTRY_TEMPLATES[newIndustry] : null

    setNodes((nds) => nds.map((node) => {
      const nodeType: string = node.data?.nodeType
      const config = { ...(node.data?.config || {}) }
      let updated = false

      if (nodeType === 'send_email' && newTemplates) {
        // Update subject if it matches old default (or is empty / no old default)
        const subjectIsDefault = !oldTemplates || config.subject === oldTemplates.email_subject || !config.subject
        if (subjectIsDefault) {
          config.subject = newTemplates.email_subject
          updated = true
        }
        // Update body if it matches old default (or is empty / no old default)
        const bodyIsDefault = !oldTemplates || config.body === oldTemplates.email_body || !config.body
        if (bodyIsDefault) {
          config.body = newTemplates.email_body
          updated = true
        }
      } else if (nodeType === 'send_sms' && newTemplates) {
        const msgIsDefault = !oldTemplates || config.message === oldTemplates.sms_message || !config.message
        if (msgIsDefault) {
          config.message = newTemplates.sms_message
          updated = true
        }
      } else if ((nodeType === 'ai_generate_email' || nodeType === 'ai_generate_sms') && newTemplates) {
        // Update prompt if it contains the old ai_prompt_context or is empty / no old default
        const promptIsDefault = !oldTemplates
          || !config.prompt
          || (oldTemplates && config.prompt?.includes(oldTemplates.ai_prompt_context))
        if (promptIsDefault) {
          config.prompt = newTemplates.ai_prompt_context
          updated = true
        }
      }

      if (!updated) return node
      return { ...node, data: { ...node.data, config } }
    }))

    setWorkflowMeta(m => ({ ...m, industry: newIndustry }))
  }, [workflowMeta.industry, setNodes])

  const handleSave = useCallback(() => {
    const updated = buildCurrentWorkflow()
    onSave(updated)
    setIsDirty(false)
  }, [buildCurrentWorkflow, onSave])

  const handleSaveAs = useCallback(() => {
    if (onSaveAs) {
      const current = buildCurrentWorkflow()
      onSaveAs(current)
    }
  }, [buildCurrentWorkflow, onSaveAs])

  const handleValidate = useCallback(() => {
    const current = buildCurrentWorkflow()
    const errors = validateWorkflow(current)
    setValidationErrors(errors.length)
    setShowValidator(true)
    setSelectedNode(null)
  }, [buildCurrentWorkflow])

  const handleDeploy = useCallback(async () => {
    const current = buildCurrentWorkflow()
    const errors = validateWorkflow(current)
    setValidationErrors(errors.length)
    if (errors.length > 0) {
      setShowValidator(true)
      setSelectedNode(null)
      return
    }

    // Save with active status first
    const deployed = { ...current, status: 'active' as const }
    onSave(deployed)
    setWorkflowMeta(m => ({ ...m, status: 'active' }))
    setIsDirty(false)

    // POST to Zeus via deploy API
    const workflowId = current.id
    try {
      const res = await fetch(`/api/workflows/${workflowId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()

      let msg: string
      if (data.deployed === true) {
        msg = 'Deployed to Zeus'
      } else if (data.success) {
        msg = 'Saved (Zeus offline — will sync later)'
      } else {
        msg = 'Saved locally'
      }

      setDeployMsg(msg)
      setTimeout(() => setDeployMsg(null), 3000)
    } catch {
      setDeployMsg('Saved locally')
      setTimeout(() => setDeployMsg(null), 3000)
    }
  }, [buildCurrentWorkflow, onSave])

  const handleValidatorSelectNode = useCallback((nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId)
    if (node) {
      setSelectedNode(node)
      setShowValidator(false)
    }
  }, [nodes])

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return
    isUndoRedoRef.current = true
    const entry = history[historyIndex - 1]
    setNodes(entry.nodes)
    setEdges(entry.edges)
    setHistoryIndex(prev => prev - 1)
  }, [history, historyIndex, setNodes, setEdges])

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return
    isUndoRedoRef.current = true
    const entry = history[historyIndex + 1]
    setNodes(entry.nodes)
    setEdges(entry.edges)
    setHistoryIndex(prev => prev + 1)
  }, [history, historyIndex, setNodes, setEdges])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      }
      if ((e.key === 'y' && (e.metaKey || e.ctrlKey)) || (e.key === 'z' && (e.metaKey || e.ctrlKey) && e.shiftKey)) {
        e.preventDefault()
        handleRedo()
      }
      if (e.key === 's' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        handleSave()
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNode && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          handleDeleteNode(selectedNode.id)
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleUndo, handleRedo, handleSave, selectedNode, handleDeleteNode])

  const { fitView } = useReactFlow()

  return (
    <div className="relative flex flex-col h-full bg-[#0a0a0a]">
      <WorkflowToolbar
        workflow={{ ...workflow, ...workflowMeta } as Workflow}
        onNameChange={(name) => setWorkflowMeta(m => ({ ...m, name }))}
        onSave={handleSave}
        onPublish={() => { setWorkflowMeta(m => ({ ...m, status: 'active' })); handleSave() }}
        onTest={() => {/* TODO: test mode */}}
        onStatusChange={(status) => setWorkflowMeta(m => ({ ...m, status }))}
        onTogglePalette={() => setShowPalette(p => !p)}
        onFitView={() => fitView({ padding: 0.2, duration: 300 })}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        isDirty={isDirty}
        saving={saving}
        showPalette={showPalette}
        onIndustryChange={handleIndustryChange}
        onValidate={handleValidate}
        onDeploy={handleDeploy}
        validationErrors={validationErrors}
      />

      {/* Deploy status toast */}
      {deployMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#111] border border-[#2a2a2a] rounded-lg text-sm text-[#e5e5e5] shadow-lg pointer-events-none animate-fade-in">
          {deployMsg}
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Node Palette */}
        {showPalette && <WorkflowNodePalette onClose={() => setShowPalette(false)} />}

        {/* Center: Canvas */}
        <div className="flex-1" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onInit={setReactFlowInstance}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            minZoom={0.2}
            maxZoom={2}
            snapToGrid
            snapGrid={[16, 16]}
            deleteKeyCode={null}
            proOptions={{ hideAttribution: true }}
            className="bg-[#0a0a0a]"
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1a1a1a" />
            <Controls
              className="!bg-[#111] !border-[#2a2a2a] !rounded-lg !shadow-lg [&>button]:!bg-[#111] [&>button]:!border-[#2a2a2a] [&>button]:!text-[#888] [&>button:hover]:!bg-[#1a1a1a] [&>button:hover]:!text-[#e5e5e5]"
            />
            <MiniMap
              nodeColor={(node) => {
                const def = getNodeDefinition(node.data?.nodeType)
                return def?.color || '#555'
              }}
              maskColor="rgba(0,0,0,0.7)"
              className="!bg-[#111] !border-[#2a2a2a] !rounded-lg"
              style={{ width: 140, height: 90 }}
            />

            {/* Empty state */}
            {nodes.length === 0 && (
              <Panel position="top-center">
                <div className="mt-32 text-center">
                  <div className="text-4xl mb-3 opacity-30">⚡</div>
                  <p className="text-sm text-[#555]">Drag nodes from the palette to get started</p>
                  <p className="text-xs text-[#333] mt-1">or use a template from the sidebar</p>
                </div>
              </Panel>
            )}
          </ReactFlow>
        </div>

        {/* Right: Inspector or Validator */}
        {showValidator && !selectedNode && (
          <WorkflowValidator
            workflow={buildCurrentWorkflow()}
            onClose={() => setShowValidator(false)}
            onSelectNode={handleValidatorSelectNode}
          />
        )}
        {selectedNode && (
          <WorkflowInspector
            node={selectedNode}
            onUpdateNode={handleUpdateNode}
            onDeleteNode={handleDeleteNode}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>
    </div>
  )
}
