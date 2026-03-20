---
phase: 03-workflows
plan: "02"
subsystem: workflow-builder
tags: [workflow, industry, templates, cascade, email, sms, ai]
dependency_graph:
  requires: []
  provides: [industry-template-cascade]
  affects: [WorkflowCanvas, WorkflowToolbar]
tech_stack:
  added: []
  patterns: [template-map, user-content-preservation, callback-prop-wiring]
key_files:
  created: []
  modified:
    - src/components/workflow/WorkflowCanvas.tsx
decisions:
  - "INDUSTRY_TEMPLATES keyed by INDUSTRIES array values from workflowTypes.ts (roofing, hvac, dental, etc.) not the 'saas/law_firm' names mentioned in plan context — matched actual codebase"
  - "User-content preservation: double-guard on both subject AND body for send_email nodes — each field checked independently so partial customization is respected"
  - "ai_generate nodes update prompt only if it contains the old ai_prompt_context string (substring match) — safe for multi-line prompts that extend the default"
  - "No changes needed to WorkflowToolbar.tsx — onIndustryChange prop and dropdown were already correctly wired from Phase 03-01"
metrics:
  duration: "~5 minutes"
  completed: "2026-03-20"
  tasks_completed: 2
  files_modified: 1
---

# Phase 03 Plan 02: Industry Template Cascade Summary

**One-liner:** INDUSTRY_TEMPLATES map with 13 vertical-specific defaults cascades email/SMS/AI node content on industry toggle while preserving user customizations.

## What Was Built

The industry selector in the workflow toolbar now propagates template changes to all relevant nodes when the industry is changed. Previously it only updated `workflow.industry` metadata without touching node content.

**New constant — `INDUSTRY_TEMPLATES`** (above component in WorkflowCanvas.tsx):
- Maps all 13 industry IDs to `{ email_subject, email_body, sms_message, ai_prompt_context }`
- Each industry has vertically-specific pain-point messaging and tokens (`{{first_name}}`, `{{company}}`, `{{sender_name}}`)
- Industries covered: roofing, hvac, dental, insurance, real-estate, legal, plumbing, auto-body, barbershops, restaurants, med-spas, contractors, dispensary

**New function — `handleIndustryChange(newIndustry: string)`** (replaces inline `setWorkflowMeta` call):
- Gets previous industry from `workflowMeta.industry`
- Looks up old and new templates from `INDUSTRY_TEMPLATES`
- Iterates all nodes via `setNodes()` functional update
- `send_email`: updates `subject` and `body` independently — only if each field still matches the old default (or is empty with no prior industry set)
- `send_sms`: updates `message` only if it matches the old default
- `ai_generate_email` / `ai_generate_sms`: updates `prompt` if it contains the old `ai_prompt_context` substring
- Calls `setWorkflowMeta` to update the industry field after node updates

## Deviations from Plan

### Notes

**1. Industry IDs differ from plan context**
- The plan context listed `saas`, `plastic_surgery`, `agency`, `law_firm` etc. as the 13 industries
- The actual `workflowTypes.ts` INDUSTRIES array contains: `roofing`, `hvac`, `dental`, `insurance`, `real-estate`, `legal`, `plumbing`, `auto-body`, `barbershops`, `restaurants`, `med-spas`, `contractors`, `dispensary`
- Templates were written for the actual codebase industries (auto-fixed, Rule 1)

**2. Task 2 required zero changes to WorkflowToolbar.tsx**
- The plan said "ensure dropdown calls onIndustryChange prop" — it already did this correctly from prior work
- The only gap was in WorkflowCanvas.tsx where the prop was passed as an inline `setWorkflowMeta` call
- Replacing that inline handler with `handleIndustryChange` satisfies both tasks in one commit

## Self-Check

- [x] `INDUSTRY_TEMPLATES` exists in WorkflowCanvas.tsx at line 32
- [x] `handleIndustryChange` exists at line 293
- [x] `onIndustryChange={handleIndustryChange}` in JSX at line 474
- [x] Toolbar `onIndustryChange` wired correctly (verified, no changes needed)
- [x] Zero new TypeScript errors in modified files
- [x] Commit `4754484` exists

## Self-Check: PASSED
