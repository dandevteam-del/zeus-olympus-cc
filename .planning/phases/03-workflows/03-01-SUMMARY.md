---
phase: 03-workflows
plan: 01
subsystem: api
tags: [nextjs, reactflow, zeus-proxy, workflow, deploy]

# Dependency graph
requires:
  - phase: 02-crm
    provides: Zeus proxy pattern (ZEUS_URL env var, fetch with AbortSignal.timeout, best-effort POST)
provides:
  - POST /api/workflows/[id] endpoint that deploys workflow to Zeus VPS
  - Deploy button in WorkflowCanvas that saves + sends to Zeus + shows toast result
affects:
  - future workflow phases (execute, monitor, scheduler)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Best-effort Zeus deploy: save locally always, mark active, attempt Zeus POST, return deployed:true/false"
    - "Deploy toast: useState<string|null> with setTimeout auto-clear at 3 seconds"

key-files:
  created: []
  modified:
    - src/app/api/workflows/[id]/route.ts
    - src/components/workflow/WorkflowCanvas.tsx

key-decisions:
  - "Workflow POST handler reads the already-saved local file rather than expecting a body — deploy is a separate action from save"
  - "handleDeploy in canvas uses workflow.id (from the Workflow type) to call the deploy API — no extra prop needed"
  - "Toast is positioned absolute at top-center of canvas root div (relative) — avoids z-index conflicts with ReactFlow panels"

patterns-established:
  - "Deploy endpoint pattern: save-locally-always + best-effort-zeus + return deployed:true/false"

requirements-completed:
  - WF-05

# Metrics
duration: 8min
completed: 2026-03-20
---

# Phase 03 Plan 01: Workflow Deploy Wiring Summary

**Deploy button now POSTs workflow to Zeus VPS with graceful offline fallback — success/failure shown as auto-clearing toast**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-20T03:59:52Z
- **Completed:** 2026-03-20T04:07:40Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Added `POST /api/workflows/[id]` route that reads the local workflow JSON, sends it to `${ZEUS_URL}/api/workflows/${id}/deploy` with a 15-second timeout, marks local status as `active` regardless of Zeus result, and returns `{ deployed: true/false }`
- Wired `handleDeploy()` in `WorkflowCanvas` to call the deploy API after saving — shows "Deployed to Zeus", "Saved (Zeus offline — will sync later)", or "Saved locally" depending on result
- Toast renders in an absolute-positioned overlay on the canvas root div and auto-clears after 3 seconds

## Task Commits

1. **Task 1: Add deploy POST handler to workflows API** - `7b9019c` (feat)
2. **Task 2: Wire deploy button to call deploy API** - `5a511e0` (feat)

## Files Created/Modified

- `src/app/api/workflows/[id]/route.ts` - Added POST handler: reads workflow, POSTs to Zeus with 15s timeout, marks active, returns deploy status
- `src/components/workflow/WorkflowCanvas.tsx` - Made handleDeploy async, added Zeus deploy fetch, deployMsg useState, and toast overlay

## Decisions Made

- Workflow POST handler reads the already-saved local file rather than expecting a request body — deploy is triggered separately from save, keeping the two concerns decoupled
- `workflow.id` is already available on the `Workflow` object passed to `WorkflowCanvas`, so no additional `workflowId` prop was needed
- Toast is `absolute` positioned at `top-14 left-1/2` relative to the canvas root div, which got `relative` added to its className to contain it

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Deploy flow is complete end-to-end: validate → save → POST to Zeus → show result
- Zeus VPS endpoint (`POST /api/workflows/:id/deploy`) does not need to exist yet — CC handles 404/timeout gracefully
- Ready for workflow execution monitoring and scheduling phases

---
*Phase: 03-workflows*
*Completed: 2026-03-20*
