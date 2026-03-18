---
phase: 01-dashboard
plan: "01"
subsystem: api-routes
tags: [api, dashboard, zeus-proxy, jobs, audit, voice, code-graph]
dependency_graph:
  requires: []
  provides: [jobs-api, audit-api, voice-history-api, code-graph-post-api]
  affects: [dashboard-page-cards]
tech_stack:
  added: []
  patterns: [zeus-proxy-with-fallback, multi-shape-normalization, parallel-fetch]
key_files:
  created: []
  modified:
    - src/app/api/jobs/route.ts
    - src/app/api/audit/route.ts
    - src/app/api/voice/history/route.ts
    - src/app/api/code-graph/route.ts
decisions:
  - "Normalize jobs route to handle three Zeus response shapes (queue obj, counts obj, raw array) via status string mapping"
  - "Audit route maps unknown field names (message/text/summary/description) to text_preview — always returns events array"
  - "Voice history fetches /health and /api/calling/calls in parallel via Promise.allSettled — no 502 on VPS down"
  - "Code-graph POST returns success:true even when VPS offline — rebuild is non-critical UI action"
metrics:
  duration: "84s"
  completed_date: "2026-03-18"
  tasks_completed: 3
  files_changed: 4
---

# Phase 01 Plan 01: Fix Dashboard API Routes Summary

Four API routes rewritten to return the shapes the dashboard cards expect, with graceful fallbacks when Zeus VPS is unreachable.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Fix jobs route to return queue counts and recent jobs list | 3f9ffde | src/app/api/jobs/route.ts |
| 2 | Fix audit events shape and voice recentCalls from Zeus | 7b7a31f | src/app/api/audit/route.ts, src/app/api/voice/history/route.ts |
| 3 | Add POST handler to code-graph route for rebuild trigger | a3edf1c | src/app/api/code-graph/route.ts |

## What Was Built

**jobs/route.ts** — Multi-shape normalizer that handles three Zeus response formats and derives `{ waiting, active, completed, failed, jobs }` by mapping status strings. Returns zeroed empty shape on any error.

**audit/route.ts** — Field-mapping normalizer that accepts Zeus responses in any format (logs/events/entries/raw array) and emits `{ success, events: [{ id, text_preview, channel, timestamp, type }] }`. Returns up to 20 most recent events.

**voice/history/route.ts** — Parallel fetch of Zeus `/health` (stats) and `/api/calling/calls` (call list) via `Promise.allSettled`. Populates `recentCalls` array with normalized call objects instead of hardcoded `[]`. Retains all existing stats/config derivation.

**code-graph/route.ts** — Added `POST` export and `export const runtime = 'nodejs'`. Tries primary endpoint `/api/code-graph/rebuild` then fallback `/api/zeus/rebuild-graph`. Returns `{ success: true }` even when VPS is offline.

## Deviations from Plan

None — plan executed exactly as written.

## Verification

TypeScript check (`npx tsc --noEmit`) shows no errors in any of the four modified files. All pre-existing errors are in `prisma/seed.ts`, `scripts/worker.ts`, and files with missing optional packages — unrelated to this plan.

## Self-Check: PASSED

- src/app/api/jobs/route.ts — FOUND
- src/app/api/audit/route.ts — FOUND
- src/app/api/voice/history/route.ts — FOUND
- src/app/api/code-graph/route.ts — FOUND
- Commit 3f9ffde — FOUND
- Commit 7b7a31f — FOUND
- Commit a3edf1c — FOUND
