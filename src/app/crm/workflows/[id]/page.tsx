'use client'

import { useParams } from 'next/navigation'
import { WorkflowEditor } from '@/components/workflow/WorkflowEditor'

export default function WorkflowEditorPage() {
  const params = useParams()
  const id = params.id as string

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0a0a]">
      {/* Back button overlay */}
      <a
        href="/crm/workflows"
        className="absolute top-3 left-3 z-50 px-3 py-1.5 bg-[#111] border border-[#2a2a2a] rounded-lg text-xs text-[#888] hover:text-[#e5e5e5] hover:bg-[#1a1a1a] transition-colors flex items-center gap-1.5"
      >
        ← Back
      </a>
      <WorkflowEditor workflowId={id} />
    </div>
  )
}
