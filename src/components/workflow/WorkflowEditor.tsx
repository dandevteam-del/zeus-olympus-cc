'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { ReactFlowProvider } from 'reactflow'
import { WorkflowCanvas } from './WorkflowCanvas'
import { type Workflow } from './workflowTypes'

const AUTOSAVE_INTERVAL = 10_000 // 10 seconds
const LOCALSTORAGE_KEY = (id: string) => `zeus-workflow-autosave-${id}`

interface WorkflowEditorProps {
  workflowId: string
}

export function WorkflowEditor({ workflowId }: WorkflowEditorProps) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)
  const latestWorkflowRef = useRef<Workflow | null>(null)
  const isDirtyRef = useRef(false)

  // Load workflow — check localStorage for autosaved draft first
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/workflows/${workflowId}`)
        const data = await res.json()
        if (data.success && data.workflow) {
          // Check for autosaved version
          const autoSaved = localStorage.getItem(LOCALSTORAGE_KEY(workflowId))
          if (autoSaved) {
            try {
              const parsed = JSON.parse(autoSaved) as Workflow
              if (parsed.updatedAt > data.workflow.updatedAt) {
                setWorkflow(parsed)
                latestWorkflowRef.current = parsed
                isDirtyRef.current = true
              } else {
                setWorkflow(data.workflow)
                latestWorkflowRef.current = data.workflow
                localStorage.removeItem(LOCALSTORAGE_KEY(workflowId))
              }
            } catch {
              setWorkflow(data.workflow)
              latestWorkflowRef.current = data.workflow
            }
          } else {
            setWorkflow(data.workflow)
            latestWorkflowRef.current = data.workflow
          }
        } else {
          setError('Workflow not found')
        }
      } catch (e) {
        setError('Failed to load workflow')
      }
      setLoading(false)
    }
    load()
  }, [workflowId])

  // Auto-save to localStorage every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (latestWorkflowRef.current && isDirtyRef.current) {
        const toSave = { ...latestWorkflowRef.current, updatedAt: new Date().toISOString() }
        localStorage.setItem(LOCALSTORAGE_KEY(workflowId), JSON.stringify(toSave))
      }
    }, AUTOSAVE_INTERVAL)
    return () => clearInterval(interval)
  }, [workflowId])

  const handleSave = useCallback(async (updated: Workflow) => {
    setSaving(true)
    latestWorkflowRef.current = updated
    isDirtyRef.current = true
    try {
      const method = workflowId.startsWith('wf-new-') ? 'POST' : 'PUT'
      const url = method === 'POST' ? '/api/workflows' : `/api/workflows/${workflowId}`
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      })
      const data = await res.json()
      if (data.success) {
        setWorkflow(updated)
        isDirtyRef.current = false
        setLastSavedAt(new Date().toLocaleTimeString())
        localStorage.removeItem(LOCALSTORAGE_KEY(workflowId))
      }
    } catch {}
    setSaving(false)
  }, [workflowId])

  // Save As (duplicate)
  const handleSaveAs = useCallback(async (updated: Workflow) => {
    const newId = `wf-${Date.now()}`
    const duplicated: Workflow = {
      ...updated,
      id: newId,
      name: `${updated.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
      status: 'draft',
    }
    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(duplicated),
      })
      const data = await res.json()
      if (data.success) {
        window.location.href = `/crm/workflows/${newId}`
      }
    } catch {}
  }, [])

  if (loading) {
    return (
      <div className="h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl mb-2 animate-pulse">⚡</div>
          <p className="text-sm text-[#555]">Loading workflow...</p>
        </div>
      </div>
    )
  }

  if (error || !workflow) {
    return (
      <div className="h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl mb-2">⚠️</div>
          <p className="text-sm text-red-400">{error || 'Workflow not found'}</p>
          <a href="/crm/workflows" className="text-xs text-[#3d7eff] mt-2 inline-block hover:underline">
            Back to workflows
          </a>
        </div>
      </div>
    )
  }

  return (
    <ReactFlowProvider>
      <WorkflowCanvas workflow={workflow} onSave={handleSave} saving={saving} onSaveAs={handleSaveAs} />
    </ReactFlowProvider>
  )
}
