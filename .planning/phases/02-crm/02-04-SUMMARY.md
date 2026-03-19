---
phase: 02-crm
plan: 04
subsystem: crm
tags: [campaigns, modal, api-proxy, next-link]
dependency_graph:
  requires: []
  provides: [POST /api/crm/campaigns proxy, NewCampaignModal, campaign detail links]
  affects: [src/app/api/crm/campaigns/route.ts, src/components/dashboard/Campaigns.tsx]
tech_stack:
  added: []
  patterns: [Next.js Link for internal routing, React controlled form with channel pills, fetch POST proxy]
key_files:
  created: []
  modified:
    - src/app/api/crm/campaigns/route.ts
    - src/components/dashboard/Campaigns.tsx
decisions:
  - "NewCampaignModal defined inline in Campaigns.tsx (not a separate file) — consistent with existing file structure"
  - "handleSubmit closes modal only on success:true; keeps modal open with error message on failure"
  - "Campaign name wrapped in Link rather than entire card — preserves card click areas for future interactions"
metrics:
  duration: 150s
  completed_date: "2026-03-19T02:37:10Z"
  tasks_completed: 2
  files_modified: 2
---

# Phase 02 Plan 04: CRM Campaigns POST Proxy and New Campaign Modal Summary

**One-liner:** POST proxy for campaign creation forwarded to Zeus VPS plus a NewCampaignModal form with channel pills and clickable campaign name links.

## What Was Built

### Task 1 — POST handler in campaigns API route (commit 4335f7b)

Added `export async function POST(req: NextRequest)` to `src/app/api/crm/campaigns/route.ts`. The handler:
- Parses the incoming JSON body
- Forwards to `${ZEUS_URL}/api/crm/campaigns` via POST with `Content-Type: application/json` and a 10-second timeout
- Returns Zeus response as-is with the original status code
- Returns `{ success: false, error: e.message }` with 503 on fetch failure

The existing GET function and all `INDUSTRY_CAMPAIGNS` / `STREAM_CAMPAIGNS` constants were left completely unchanged.

### Task 2 — NewCampaignModal and detail links in Campaigns.tsx (commit c0862b6)

**Part A — "+ New Campaign" button:** Added to the toolbar div alongside "Sync All Leads". Uses `setShowNewCampaignModal(true)` on click.

**Part B — NewCampaignModal component:** Inline in same file. Fields:
- Campaign Name (required text input)
- Type (select: monetization, lead-gen, drip, omnichannel)
- Target Audience (optional text)
- Channels (7 toggle pills from `ALL_CHANNELS` constant — selected state uses `ob-gradient-bg`, unselected uses border styling)

Submit handler POSTs to `/api/crm/campaigns` with `{ name, type, target_audience, channels, status: 'active' }`. On `success: true` closes modal and calls `loadCampaigns()`. On failure shows red error text inside modal.

**Part C — Detail links:** Campaign name in `CampaignCard` wrapped in `<Link href={/crm/campaigns/${c.id}}>` with hover:text-blue-400 transition. `Link` imported from `next/link` at top of file.

## Verification Results

1. `grep "^export async function POST"` in route.ts — confirmed line 32
2. `grep "NewCampaignModal|showNewCampaignModal|handleCreateCampaign|crm/campaigns"` in Campaigns.tsx — all present
3. `npx tsc --noEmit` — zero errors in modified files (pre-existing errors in unrelated files: prisma/seed.ts, scripts/worker.ts, calling/* — out of scope)
4. POST /api/crm/campaigns proxies to Zeus VPS — handler confirmed
5. "+ New Campaign" button present in toolbar
6. Campaign names are Next.js Link elements pointing to /crm/campaigns/[id]
7. GET campaigns function unchanged

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check: PASSED

- route.ts: FOUND
- Campaigns.tsx: FOUND
- Commit 4335f7b: FOUND
- Commit c0862b6: FOUND
