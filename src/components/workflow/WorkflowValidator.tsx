'use client'

import { useState, useMemo } from 'react'
import { type Workflow, getNodeDefinition } from './workflowTypes'

export interface ValidationError {
  nodeId: string
  nodeLabel: string
  field: string
  message: string
}

export function validateWorkflow(workflow: Workflow): ValidationError[] {
  const errors: ValidationError[] = []

  for (const node of workflow.nodes) {
    const def = getNodeDefinition(node.type)
    if (!def) continue

    const label = node.label || def.label

    // Check required fields from configSchema
    for (const field of def.configSchema) {
      if (field.required) {
        const val = node.config?.[field.key]
        if (val === undefined || val === null || val === '') {
          errors.push({
            nodeId: node.id,
            nodeLabel: label,
            field: field.key,
            message: `"${field.label}" is required`,
          })
        }
      }
    }

    // Email nodes without subject/body
    if (node.type === 'send_email' || node.type === 'voiceless_email_drop') {
      if (!node.config?.subject) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'subject', message: 'Email subject is empty' })
      }
      if (!node.config?.body && node.type === 'send_email') {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'body', message: 'Email body is empty' })
      }
    }

    // Call nodes without phone number
    if (node.type === 'queue_call' || node.type === 'voiceless_ringless_vm') {
      if (!node.config?.to) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'to', message: 'Phone number is empty' })
      }
    }

    // Webhook nodes without URL
    if (node.type === 'send_webhook') {
      if (!node.config?.url) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'url', message: 'Webhook URL is empty' })
      }
    }

    // Delay nodes with 0 or negative values
    if (node.type === 'delay') {
      const amount = node.config?.amount
      if (amount !== undefined && amount !== null && amount <= 0) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'amount', message: 'Delay amount must be positive' })
      }
    }

    // If/Else nodes without conditions
    if (node.type === 'logic_if_else') {
      if (!node.config?.field) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'field', message: 'Condition field is empty' })
      }
    }

    // Link Playbook without target
    if (node.type === 'link_playbook') {
      if (!node.config?.target_workflow_id) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: 'target_workflow_id', message: 'Target workflow is not set' })
      }
    }

    // SMS nodes without body
    if (node.type === 'send_sms' || node.type === 'voiceless_sms_blast') {
      const bodyKey = node.type === 'send_sms' ? 'body' : 'message'
      if (!node.config?.[bodyKey]) {
        errors.push({ nodeId: node.id, nodeLabel: label, field: bodyKey, message: 'Message body is empty' })
      }
    }
  }

  return errors
}

interface WorkflowValidatorProps {
  workflow: Workflow
  onClose: () => void
  onSelectNode?: (nodeId: string) => void
}

export function WorkflowValidator({ workflow, onClose, onSelectNode }: WorkflowValidatorProps) {
  const errors = useMemo(() => validateWorkflow(workflow), [workflow])
  const validNodes = useMemo(() => {
    const errorNodeIds = new Set(errors.map(e => e.nodeId))
    return workflow.nodes.filter(n => !errorNodeIds.has(n.id))
  }, [workflow.nodes, errors])

  const allValid = errors.length === 0

  return (
    <div className="w-80 bg-[#111] border-l border-[#1e1e1e] flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[#1e1e1e] flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-[#e5e5e5]">Workflow Validation</h3>
          <button onClick={onClose} className="text-[#555] hover:text-[#e5e5e5] text-sm p-1">✕</button>
        </div>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
          allValid ? 'bg-green-900/20 text-green-400 border border-green-500/20' : 'bg-red-900/20 text-red-400 border border-red-500/20'
        }`}>
          <span>{allValid ? '✓' : '✕'}</span>
          <span>{allValid ? 'All nodes valid — ready to deploy' : `${errors.length} issue${errors.length > 1 ? 's' : ''} found`}</span>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ scrollbarWidth: 'thin', scrollbarColor: '#333 transparent' }}>
        {/* Errors */}
        {errors.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-[#888] uppercase tracking-wider">Issues</p>
            {errors.map((err, i) => (
              <button
                key={`${err.nodeId}-${err.field}-${i}`}
                onClick={() => onSelectNode?.(err.nodeId)}
                className="w-full text-left bg-red-900/10 border border-red-500/15 rounded-lg px-3 py-2 hover:bg-red-900/20 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-red-400 text-xs">✕</span>
                  <span className="text-xs text-[#e5e5e5] font-medium truncate">{err.nodeLabel}</span>
                </div>
                <p className="text-[10px] text-red-400/80 mt-0.5 ml-4">{err.message}</p>
              </button>
            ))}
          </div>
        )}

        {/* Valid nodes */}
        {validNodes.length > 0 && (
          <div className="space-y-1.5 mt-3">
            <p className="text-[10px] font-semibold text-[#888] uppercase tracking-wider">Valid Nodes</p>
            {validNodes.map(node => {
              const def = getNodeDefinition(node.type)
              return (
                <div
                  key={node.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0a0a0a] border border-[#1e1e1e]"
                >
                  <span className="text-green-400 text-xs">✓</span>
                  <span className="text-[10px] text-[#888]">{def?.icon}</span>
                  <span className="text-xs text-[#e5e5e5] truncate">{node.label || def?.label}</span>
                </div>
              )
            })}
          </div>
        )}

        {workflow.nodes.length === 0 && (
          <div className="text-center py-8">
            <p className="text-xs text-[#555]">No nodes to validate</p>
          </div>
        )}
      </div>
    </div>
  )
}
