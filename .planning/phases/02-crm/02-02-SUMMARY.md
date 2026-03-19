---
phase: 02-crm
plan: 02
subsystem: crm
tags: [lead-detail, api-proxy, navigation, clickable-rows]
dependency_graph:
  requires: []
  provides: [GET /api/crm/leads/[id], /crm/leads/[id] detail page, clickable lead rows]
  affects: [Leads.tsx, crm navigation]
tech_stack:
  added: []
  patterns: [Next.js dynamic route params (Promise<{ id: string }>), useParams hook, graceful empty states]
key_files:
  created:
    - src/app/api/crm/leads/[id]/route.ts
    - src/app/crm/leads/[id]/page.tsx
  modified:
    - src/components/dashboard/Leads.tsx
decisions:
  - "Pass Zeus status code through (res.status) so 404s propagate correctly to the frontend"
  - "Only make the name text a link, not the entire row, to preserve the stage select dropdown interaction"
  - "Handle Zeus response as data.lead || data to cover both { success, lead } and bare lead object shapes"
metrics:
  duration_minutes: 1
  tasks_completed: 2
  tasks_total: 2
  files_created: 2
  files_modified: 1
  completed_date: "2026-03-19"
---

# Phase 02 Plan 02: Lead Detail Page Summary

**One-liner:** GET /api/crm/leads/[id] proxy to Zeus VPS with lead detail page showing full contact info, activity log, and notes via useParams hook.

## What Was Built

- **API route** `GET /api/crm/leads/[id]` — proxies to `ZEUS_URL/api/crm/leads/${id}`, passes Zeus status codes through (including 404), returns 503 on network failure.
- **Lead detail page** at `/crm/leads/[id]` — `'use client'` component using `useParams()`, fetches the API route on mount, shows loading/not-found/detail states. Displays: contact info grid (2-col), activity log with timeline dots and timestamps, notes list — all with graceful empty states.
- **Clickable rows** — Leads.tsx name cell wrapped with `next/link` `<Link>` to `/crm/leads/${lead.id}` with hover:text-blue-400 styling. Stage select dropdown untouched.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create GET single lead API route | bea8792 | src/app/api/crm/leads/[id]/route.ts |
| 2 | Create lead detail page and make rows clickable | 78c4ee6 | src/app/crm/leads/[id]/page.tsx, src/components/dashboard/Leads.tsx |

## Decisions Made

1. **Status code passthrough** — `NextResponse.json(data, { status: res.status })` so the frontend can detect 404 from Zeus without inspecting the body.
2. **Name-only link, not full row** — avoids breaking the stage select dropdown in the same row.
3. **Dual response shape handling** — `data.lead || data` handles `{ success: true, lead: {...} }` and bare object shapes from Zeus.

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check

- [x] `src/app/api/crm/leads/[id]/route.ts` — created
- [x] `src/app/crm/leads/[id]/page.tsx` — created
- [x] `src/components/dashboard/Leads.tsx` — modified with Link import and clickable name
- [x] Task 1 commit: bea8792
- [x] Task 2 commit: 78c4ee6
- [x] Zero TypeScript errors in new files (pre-existing errors in unrelated files only)

## Self-Check: PASSED
