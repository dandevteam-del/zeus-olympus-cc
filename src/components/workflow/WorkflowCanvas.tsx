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
        onIndustryChange={(industry) => setWorkflowMeta(m => ({ ...m, industry }))}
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
