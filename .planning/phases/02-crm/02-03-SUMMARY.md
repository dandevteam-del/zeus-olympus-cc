---
phase: 02-crm
plan: 03
subsystem: ui
tags: [react, nextjs, drag-and-drop, kanban, crm, pipeline]

# Dependency graph
requires:
  - phase: 02-crm-01
    provides: CRM leads API and Add Lead modal
  - phase: 02-crm-02
    provides: Lead detail page at /crm/leads/[id]
provides:
  - Native HTML5 drag-and-drop Kanban board on Pipeline page
  - Enriched lead cards with clickable name links, company, industry badge, stage badge
  - Drop target visual highlighting and card drag opacity feedback
  - Stage persistence via PUT /api/crm/leads/[id]/stage on drop
affects: [02-crm, pipeline, leads]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Native HTML5 drag-and-drop (draggable, onDragStart, onDragOver, onDrop) — no library
    - Capture dragged ID in local variable before clearing state to avoid async closure bugs
    - Drop target ring highlighting (ring-2 ring-blue-500/50) via conditional className

key-files:
  created: []
  modified:
    - src/components/dashboard/Pipeline.tsx

key-decisions:
  - "Use native HTML5 drag-and-drop only — no @hello-pangea/dnd or react-beautiful-dnd to avoid npm install"
  - "Capture dragLeadId in local variable before setDragLeadId(null) to avoid stale closure in async handleDrop"
  - "Keep 'Move to next stage' fallback button for non-terminal stages alongside drag-and-drop"

patterns-established:
  - "Drag state: dragLeadId (string|null) + dragOverStage (string|null) as separate useState"
  - "handleDrop captures state to local var before clearing state to use in async fetch"

requirements-completed: [CRM-04, CRM-05]

# Metrics
duration: 6min
completed: 2026-03-19
---

# Phase 02 Plan 03: Pipeline Kanban Drag-and-Drop Summary

**HTML5 drag-and-drop Kanban board with enriched cards (name link, company, industry badge, stage badge) persisting stage changes via PUT /api/crm/leads/[id]/stage**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-03-19T02:34:59Z
- **Completed:** 2026-03-19T02:40:57Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Full drag-and-drop Kanban: cards are draggable between stage columns, drop fires PUT to update stage
- Drop column highlights with ring-2 ring-blue-500/50 when a card is dragged over it
- Dragged card dims to opacity-50 for clear visual feedback
- Lead name rendered as `<Link>` to `/crm/leads/[id]` with hover color transition
- Company shown below name when present; industry badge and stage badge in card footer
- Preserved existing fallback "Move to next stage" button for non-terminal stages
- Zero new npm dependencies

## Task Commits

Each task was committed atomically:

1. **Task 1: Add drag-and-drop and enrich Pipeline cards** - `f5fe067` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified
- `src/components/dashboard/Pipeline.tsx` - Rewritten with HTML5 drag-and-drop, enriched cards, and Link navigation

## Decisions Made
- Native HTML5 drag-and-drop only — plan explicitly forbade @hello-pangea/dnd and react-beautiful-dnd
- Captured `dragLeadId` into a local `leadId` constant before async state clears to avoid stale closure bug
- Kept fallback "Move to next stage" button as plan specified, only omitting for terminal stages

## Deviations from Plan

**1. [Rule 1 - Bug] Fixed stale closure in handleDrop async function**
- **Found during:** Task 1 (implementing handleDrop)
- **Issue:** Original draft used `updatingId ?? dragLeadId` in the fetch URL, but both state values get cleared before the fetch, causing incorrect API call
- **Fix:** Captured `dragLeadId` into `const leadId = dragLeadId` before clearing state, then used `leadId` in the fetch
- **Files modified:** src/components/dashboard/Pipeline.tsx
- **Verification:** Logic review confirms `leadId` is closed-over correctly before any setState call
- **Committed in:** f5fe067 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - bug)
**Impact on plan:** Essential correctness fix. No scope creep.

## Issues Encountered
- Pre-existing TypeScript errors exist in unrelated files (prisma/seed.ts, calling/, scripts/). Pipeline.tsx itself has zero errors.

## Next Phase Readiness
- Pipeline Kanban drag-and-drop complete
- CRM-04 and CRM-05 requirements satisfied
- Phase 02-crm ready to continue with remaining plans

---
*Phase: 02-crm*
*Completed: 2026-03-19*
