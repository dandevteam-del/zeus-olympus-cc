'use client'

import { useState, useCallback } from 'react'
import { getNodeDefinition, TEMPLATE_TOKENS, type ConfigField } from './workflowTypes'
import type { Node } from 'reactflow'

interface WorkflowInspectorProps {
  node: Node | null
  onUpdateNode: (nodeId: string, data: any) => void
  onDeleteNode: (nodeId: string) => void
  onClose: () => void
}

export function WorkflowInspector({ node, onUpdateNode, onDeleteNode, onClose }: WorkflowInspectorProps) {
  const [activeTab, setActiveTab] = useState<'config' | 'preview'>('config')
  const [showTemplateEditor, setShowTemplateEditor] = useState(false)

  if (!node) return null

  const def = getNodeDefinition(node.data.nodeType)
  if (!def) return null

  const isEmailNode = node.data.nodeType === 'send_email' || node.data.nodeType === 'ai_generate_email' || node.data.nodeType === 'voiceless_email_drop'

  return (
    <div className="w-80 bg-[#111] border-l border-[#1e1e1e] flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[#1e1e1e] flex-shrink-0">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
              style={{ backgroundColor: def.color + '20', color: def.color }}
            >
              {def.icon}
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#e5e5e5]">{node.data.label || def.label}</h3>
              <p className="text-[10px] text-[#555] capitalize">{def.category}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#555] hover:text-[#e5e5e5] text-sm p-1">✕</button>
        </div>
        <p className="text-[10px] text-[#888] mt-2 leading-relaxed">{def.description}</p>
      </div>

      {/* Tabs for email nodes */}
      {isEmailNode && (
        <div className="flex border-b border-[#1e1e1e] flex-shrink-0">
          <button
            onClick={() => setActiveTab('config')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'config' ? 'text-[#e5e5e5] border-b-2 border-blue-500' : 'text-[#555] hover:text-[#888]'
            }`}
          >
            Config
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'preview' ? 'text-[#e5e5e5] border-b-2 border-blue-500' : 'text-[#555] hover:text-[#888]'
            }`}
          >
            Preview
          </button>
        </div>
      )}

      {/* Config tab */}
      {activeTab === 'config' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollbarWidth: 'thin', scrollbarColor: '#333 transparent' }}>
          {/* Node label */}
          <FieldGroup label="Node Label">
            <input
              type="text"
              value={node.data.label || ''}
              onChange={(e) => onUpdateNode(node.id, { ...node.data, label: e.target.value })}
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-xs text-[#e5e5e5] focus:outline-none focus:border-[#3d7eff]/50"
              placeholder={def.label}
            />
          </FieldGroup>

          {/* Schema-driven config fields */}
          {def.configSchema.map(field => (
            <ConfigFieldRenderer
              key={field.key}
              field={field}
              value={node.data.config?.[field.key] ?? field.defaultValue ?? ''}
              onChange={(val) => {
                const newConfig = { ...node.data.config, [field.key]: val }
                const preview = buildConfigPreview(def.configSchema, newConfig)
                onUpdateNode(node.id, { ...node.data, config: newConfig, configPreview: preview })
              }}
            />
          ))}
        </div>
      )}

      {/* Email Preview tab */}
      {activeTab === 'preview' && isEmailNode && (
        <div className="flex-1 overflow-y-auto flex flex-col" style={{ scrollbarWidth: 'thin', scrollbarColor: '#333 transparent' }}>
          <EmailPreviewPanel
            config={node.data.config || {}}
            onEditTemplate={() => setShowTemplateEditor(true)}
          />
        </div>
      )}

      {/* Template Editor Modal */}
      {showTemplateEditor && isEmailNode && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-6">
          <div className="bg-[#111] border border-[#2a2a2a] rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="px-4 py-3 border-b border-[#1e1e1e] flex items-center justify-between flex-shrink-0">
              <h3 className="text-sm font-bold text-[#e5e5e5]">Edit Email Template</h3>
              <button onClick={() => setShowTemplateEditor(false)} className="text-[#555] hover:text-[#e5e5e5] text-sm p-1">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <textarea
                value={node.data.config?.body || ''}
                onChange={(e) => {
                  const newConfig = { ...node.data.config, body: e.target.value }
                  const preview = buildConfigPreview(def.configSchema, newConfig)
                  onUpdateNode(node.id, { ...node.data, config: newConfig, configPreview: preview })
                }}
                className="w-full h-64 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-4 py-3 text-xs text-[#e5e5e5] font-mono resize-y focus:outline-none focus:border-[#3d7eff]/50"
                placeholder="Enter HTML or plain text email body..."
              />
              <div className="mt-4">
                <p className="text-[10px] font-semibold text-[#888] uppercase tracking-wider mb-2">Preview</p>
                <div className="bg-white rounded-lg p-4 min-h-[120px]">
                  <div
                    className="text-xs text-[#333] leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: replaceTokensWithSample(node.data.config?.body || '<p>Email body will appear here...</p>') }}
                  />
                </div>
              </div>
            </div>
            <div className="px-4 py-3 border-t border-[#1e1e1e] flex justify-end flex-shrink-0">
              <button
                onClick={() => setShowTemplateEditor(false)}
                className="px-4 py-2 ob-gradient-bg text-white text-xs font-medium rounded-lg hover:opacity-90 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-3 border-t border-[#1e1e1e] flex-shrink-0 space-y-2">
        <button
          onClick={() => onDeleteNode(node.id)}
          className="w-full px-3 py-2 bg-red-900/20 text-red-400 rounded-lg text-xs font-medium hover:bg-red-900/30 transition-colors border border-red-500/20"
        >
          Delete Node
        </button>
      </div>
    </div>
  )
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-[#888] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function ConfigFieldRenderer({ field, value, onChange }: { field: ConfigField; value: any; onChange: (v: any) => void }) {
  const [showTokens, setShowTokens] = useState(false)

  const insertToken = useCallback((token: string) => {
    onChange((value || '') + token)
    setShowTokens(false)
  }, [value, onChange])

  const inputClass = "w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-xs text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-[#3d7eff]/50 focus:ring-1 focus:ring-[#3d7eff]/20"

  return (
    <FieldGroup label={field.label + (field.required ? ' *' : '')}>
      {field.type === 'text' && (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={inputClass}
        />
      )}

      {field.type === 'tokens' && (
        <div className="space-y-1">
          <div className="relative">
            <input
              type="text"
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              className={inputClass + ' pr-8'}
            />
            <button
              onClick={() => setShowTokens(!showTokens)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#3d7eff] text-xs"
              title="Insert variable"
            >
              {'{ }'}
            </button>
          </div>
          {showTokens && (
            <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-1 max-h-32 overflow-y-auto">
              {TEMPLATE_TOKENS.map(t => (
                <button
                  key={t.token}
                  onClick={() => insertToken(t.token)}
                  className="w-full text-left px-2 py-1 text-[10px] hover:bg-[#1a1a1a] rounded flex items-center gap-2"
                >
                  <code className="text-[#3d7eff]">{t.token}</code>
                  <span className="text-[#555]">{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {field.type === 'textarea' && (
        <div className="space-y-1">
          <div className="relative">
            <textarea
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              rows={4}
              className={inputClass + ' resize-y min-h-[80px]'}
            />
            <button
              onClick={() => setShowTokens(!showTokens)}
              className="absolute right-2 top-2 text-[#555] hover:text-[#3d7eff] text-[10px] bg-[#1a1a1a] px-1.5 py-0.5 rounded"
              title="Insert variable"
            >
              {'{{ }}'}
            </button>
          </div>
          {showTokens && (
            <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg p-1 max-h-32 overflow-y-auto">
              {TEMPLATE_TOKENS.map(t => (
                <button
                  key={t.token}
                  onClick={() => insertToken(t.token)}
                  className="w-full text-left px-2 py-1 text-[10px] hover:bg-[#1a1a1a] rounded flex items-center gap-2"
                >
                  <code className="text-[#3d7eff]">{t.token}</code>
                  <span className="text-[#555]">{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {field.type === 'select' && (
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass + ' cursor-pointer'}
        >
          <option value="">Select...</option>
          {field.options?.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      )}

      {field.type === 'number' && (
        <input
          type="number"
          value={value ?? ''}
          onChange={(e) => onChange(Number(e.target.value))}
          placeholder={field.placeholder}
          className={inputClass + ' w-24'}
        />
      )}

      {field.type === 'toggle' && (
        <button
          onClick={() => onChange(!value)}
          className={`w-10 h-5 rounded-full transition-colors flex items-center px-0.5 ${
            value ? 'bg-blue-600 justify-end' : 'bg-[#333] justify-start'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow" />
        </button>
      )}

      {field.type === 'json' && (
        <textarea
          value={typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value))
            } catch {
              onChange(e.target.value)
            }
          }}
          placeholder={field.placeholder || '{}'}
          rows={4}
          className={inputClass + ' font-mono text-[10px] resize-y min-h-[80px]'}
        />
      )}
    </FieldGroup>
  )
}

// Sample data for email template preview
const SAMPLE_DATA: Record<string, string> = {
  '{{first_name}}': 'John',
  '{{last_name}}': 'Smith',
  '{{full_name}}': 'John Smith',
  '{{email}}': 'john@acmecorp.com',
  '{{phone}}': '(555) 123-4567',
  '{{company}}': 'Acme Corp',
  '{{industry}}': 'Technology',
  '{{title}}': 'VP of Operations',
  '{{pipeline_stage}}': 'Interested',
  '{{last_contacted_at}}': '3 days ago',
  '{{campaign_name}}': 'Q1 Outreach',
  '{{assigned_rep}}': 'Daniel',
  '{{custom.field}}': '[Custom Value]',
}

function replaceTokensWithSample(text: string): string {
  let result = text
  for (const [token, value] of Object.entries(SAMPLE_DATA)) {
    result = result.replaceAll(token, value)
  }
  return result
}

function EmailPreviewPanel({ config, onEditTemplate }: { config: Record<string, any>; onEditTemplate: () => void }) {
  const subject = replaceTokensWithSample(config.subject || '(No subject)')
  const body = config.body || ''
  const isHtml = body.includes('<') && body.includes('>')

  return (
    <div className="p-4 space-y-3">
      {/* Subject preview */}
      <div>
        <p className="text-[10px] font-semibold text-[#888] uppercase tracking-wider mb-1">Subject</p>
        <p className="text-xs text-[#e5e5e5] bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg px-3 py-2">{subject}</p>
      </div>

      {/* Email body preview */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-[10px] font-semibold text-[#888] uppercase tracking-wider">Body Preview</p>
          <button
            onClick={onEditTemplate}
            className="text-[10px] text-[#3d7eff] hover:text-blue-300 transition-colors"
          >
            Edit Template
          </button>
        </div>
        <div className="bg-white rounded-lg overflow-hidden border border-[#2a2a2a]">
          {/* Email header bar */}
          <div className="bg-[#f5f5f5] px-3 py-2 border-b border-[#e0e0e0]">
            <p className="text-[10px] text-[#999]">To: {replaceTokensWithSample(config.to || '{{email}}')}</p>
            <p className="text-[10px] text-[#333] font-medium">{subject}</p>
          </div>
          {/* Body */}
          <div className="px-4 py-3 min-h-[100px]">
            {body ? (
              isHtml ? (
                <div
                  className="text-xs text-[#333] leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: replaceTokensWithSample(body) }}
                />
              ) : (
                <p className="text-xs text-[#333] leading-relaxed whitespace-pre-wrap">
                  {replaceTokensWithSample(body)}
                </p>
              )
            ) : (
              <p className="text-xs text-[#999] italic">No email body configured</p>
            )}
          </div>
        </div>
      </div>

      {/* Template info */}
      {config.template && config.template !== 'none' && (
        <div className="flex items-center gap-2 px-3 py-2 bg-blue-900/10 border border-blue-500/20 rounded-lg">
          <span className="text-[10px] text-blue-400">Template: {config.template.replace(/_/g, ' ')}</span>
        </div>
      )}
    </div>
  )
}

function buildConfigPreview(schema: ConfigField[], config: Record<string, any>): string {
  const parts: string[] = []
  for (const field of schema) {
    const val = config[field.key]
    if (val != null && val !== '' && val !== field.defaultValue) {
      if (typeof val === 'string' && val.length > 40) {
        parts.push(`${field.label}: ${val.substring(0, 40)}...`)
      } else {
        parts.push(`${field.label}: ${val}`)
      }
    }
  }
  return parts.join(' | ') || ''
}
