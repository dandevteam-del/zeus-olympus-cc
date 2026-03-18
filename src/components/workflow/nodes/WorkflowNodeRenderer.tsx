'use client'

import { memo } from 'react'
import { Handle, Position, type NodeProps } from 'reactflow'
import { getNodeDefinition } from '../workflowTypes'

function WorkflowNodeRenderer({ data, selected }: NodeProps) {
  const def = getNodeDefinition(data.nodeType)
  const icon = def?.icon || '⬡'
  const color = def?.color || '#555'
  const label = data.label || def?.label || 'Unknown'
  const category = def?.category || 'internal'
  const isTrigger = category === 'triggers'
  const isCondition = category === 'logic'
  const isCallNode = data.nodeType === 'queue_call' || data.nodeType === 'vapi_call_confirmation'
  const callStatus = data.callStatus as string | undefined // queued | ringing | answered | voicemail | failed
  const hasError = data.runStatus === 'failed'
  const isRunning = data.runStatus === 'running'
  const isCompleted = data.runStatus === 'completed'

  return (
    <div
      className={`
        group relative min-w-[200px] max-w-[260px] rounded-xl
        transition-all duration-200
        ${selected
          ? 'ring-2 ring-blue-500/60 shadow-lg shadow-blue-500/20 scale-[1.02]'
          : 'hover:ring-1 hover:ring-[#333]'
        }
        ${hasError ? 'ring-2 ring-red-500/60' : ''}
        ${isRunning ? 'ring-2 ring-amber-500/60 animate-pulse' : ''}
        ${isCompleted ? 'ring-1 ring-green-500/40' : ''}
      `}
      style={{ minWidth: 200 }}
    >
      {/* Node body */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center gap-2 px-3 py-2 border-b border-[#2a2a2a]"
          style={{ borderTopColor: color, borderTopWidth: 3, borderTopStyle: 'solid' }}
        >
          <span className="text-base">{icon}</span>
          <span className="text-xs font-semibold text-[#e5e5e5] truncate flex-1">{label}</span>
          {data.runStatus && (
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
              isRunning ? 'bg-amber-400 animate-pulse' :
              isCompleted ? 'bg-green-400' :
              hasError ? 'bg-red-400' : 'bg-[#555]'
            }`} />
          )}
        </div>

        {/* Config preview */}
        <div className="px-3 py-2 space-y-1">
          {data.configPreview ? (
            <p className="text-[10px] text-[#888] leading-relaxed line-clamp-3 font-mono">
              {data.configPreview}
            </p>
          ) : (
            <p className="text-[10px] text-[#555] italic">Click to configure</p>
          )}

          {/* Call status indicators */}
          {isCallNode && callStatus && (
            <div className={`flex items-center gap-1.5 mt-1 px-2 py-1 rounded text-[9px] font-medium ${
              callStatus === 'queued' ? 'bg-[#222] text-[#888]' :
              callStatus === 'ringing' ? 'bg-amber-900/20 text-amber-400' :
              callStatus === 'answered' ? 'bg-green-900/20 text-green-400' :
              callStatus === 'voicemail' ? 'bg-blue-900/20 text-blue-400' :
              callStatus === 'failed' ? 'bg-red-900/20 text-red-400' :
              'bg-[#222] text-[#888]'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                callStatus === 'queued' ? 'bg-[#555]' :
                callStatus === 'ringing' ? 'bg-amber-400 animate-pulse' :
                callStatus === 'answered' ? 'bg-green-400' :
                callStatus === 'voicemail' ? 'bg-blue-400' :
                callStatus === 'failed' ? 'bg-red-400' : 'bg-[#555]'
              }`} />
              {callStatus === 'queued' && 'Queued'}
              {callStatus === 'ringing' && 'Ringing...'}
              {callStatus === 'answered' && 'Answered'}
              {callStatus === 'voicemail' && 'Voicemail'}
              {callStatus === 'failed' && 'Failed'}
            </div>
          )}
        </div>
      </div>

      {/* Input handle — not on triggers */}
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-3 !h-3 !bg-[#333] !border-2 !border-[#555] hover:!bg-blue-500 hover:!border-blue-400 !-top-1.5 transition-colors"
        />
      )}

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="default"
        className="!w-3 !h-3 !bg-[#333] !border-2 !border-[#555] hover:!bg-blue-500 hover:!border-blue-400 !-bottom-1.5 transition-colors"
      />

      {/* Condition nodes get extra handles for true/false */}
      {isCondition && (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="true"
            className="!w-3 !h-3 !bg-green-800 !border-2 !border-green-500 hover:!bg-green-500 !-right-1.5 transition-colors"
            style={{ top: '60%' }}
          />
          <Handle
            type="source"
            position={Position.Left}
            id="false"
            className="!w-3 !h-3 !bg-red-800 !border-2 !border-red-500 hover:!bg-red-500 !-left-1.5 transition-colors"
            style={{ top: '60%' }}
          />
          <span className="absolute -right-6 text-[9px] text-green-500 font-mono" style={{ top: '55%' }}>T</span>
          <span className="absolute -left-6 text-[9px] text-red-500 font-mono" style={{ top: '55%' }}>F</span>
        </>
      )}
    </div>
  )
}

export default memo(WorkflowNodeRenderer)
