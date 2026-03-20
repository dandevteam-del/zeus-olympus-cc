# Requirements: Zeus Olympus Control Center

**Defined:** 2026-03-18
**Core Value:** Every button performs a real action. Every page does what it says.

## v1 Requirements

### Dashboard
- [x] **DASH-01**: Dashboard shows live Zeus engine status (provider, model, uptime, memory)
- [x] **DASH-02**: Dashboard shows Olympus hierarchy cards with real Zeus/Poseidon/Hades data
- [x] **DASH-03**: Dashboard shows recent activity feed from Zeus audit trail
- [x] **DASH-04**: Quick action buttons work (Refresh Code Graph, Call Center link, etc.)
- [x] **DASH-05**: Voice system card shows real call stats and working "Make Call" button
- [x] **DASH-06**: CRM overview tab shows real lead/pipeline/campaign data
- [x] **DASH-07**: Queue card shows real job queue stats via SSE or polling

### CRM
- [x] **CRM-01**: Leads page lists real leads from Zeus CRM with search and filter
- [x] **CRM-02**: "Add Lead" form creates real lead in Zeus CRM
- [x] **CRM-03**: Lead detail view shows full contact info, activity history, notes
- [x] **CRM-04**: Pipeline page shows real pipeline stages with drag-and-drop stage changes
- [x] **CRM-05**: Pipeline deal cards show value, contact, stage, and are clickable
- [x] **CRM-06**: Campaigns page lists real campaigns with status, sent, open, reply stats
- [x] **CRM-07**: "New Campaign" creates a real campaign with email/SMS templates
- [x] **CRM-08**: Campaign detail shows touchpoint timeline and per-lead engagement

### Workflows
- [x] **WF-01**: Workflow list shows saved workflows with CRUD (create, edit, duplicate, delete)
- [x] **WF-02**: Workflow editor: drag-and-drop nodes from palette onto canvas
- [x] **WF-03**: Workflow editor: connect nodes with edges, configure each node's settings
- [x] **WF-04**: Workflow save persists to storage (load on revisit)
- [x] **WF-05**: Workflow deploy sends to Zeus engine for execution
- [x] **WF-06**: Email nodes show HTML preview with rendered template
- [x] **WF-07**: Node validation checks all required fields before deploy
- [x] **WF-08**: Industry toggle changes templates across all nodes

### Platform (App Builder)
- [x] **PLAT-01**: Template gallery shows 8+ starter templates
- [x] **PLAT-02**: Chat input generates real website code via Anthropic API
- [x] **PLAT-03**: Live preview renders generated HTML/CSS/JS in iframe
- [x] **PLAT-04**: File tree shows generated project structure
- [x] **PLAT-05**: Version history saves and restores previous generations
- [x] **PLAT-06**: Deploy button deploys to Vercel
- [x] **PLAT-07**: Screenshot-to-code converts uploaded image to code
- [x] **PLAT-08**: Clone site clones existing URL into editable project

### Calling
- [x] **CALL-01**: Call history table shows real calls with duration, status, recording link
- [x] **CALL-02**: "Make Call" button initiates real outbound call via VAPI/Twilio
- [x] **CALL-03**: Contact management: add, edit, delete, import contacts
- [x] **CALL-04**: Voice profile management: create/edit VAPI agent profiles
- [x] **CALL-05**: Campaign calling: bulk call campaigns with script and progress tracking
- [x] **CALL-06**: Voice config: select voice provider, voice ID, NEPQ settings

### Skills
- [x] **SKL-01**: Skills page lists all 739 skills with search, filter by category
- [x] **SKL-02**: Skill detail page shows SKILL.md content, triggers, config
- [x] **SKL-03**: "Test Skill" button executes skill via Zeus and shows result
- [x] **SKL-04**: Skill upload (new skill) creates SKILL.md + run.js via form
- [x] **SKL-05**: Skill tree visualization shows dependency graph

### Playbooks
- [x] **PB-01**: Playbook grid shows all 5 playbooks (10K-50K) with real campaign stats
- [x] **PB-02**: Playbook detail shows full touchpoint timeline (per-day view)
- [x] **PB-03**: Email template preview renders real branded HTML with variable substitution
- [x] **PB-04**: Variable editor updates preview in real-time
- [x] **PB-05**: Launch wizard collects leads/industry/config and POSTs to Zeus API
- [x] **PB-06**: Active campaign dashboard shows progress, revenue, engagement per lead

### JARVIS
- [x] **JAR-01**: System vitals display (CPU, memory, disk, uptime) with real VPS data
- [x] **JAR-02**: Threat indicator shows crash guardian mode, active alerts
- [x] **JAR-03**: Swarm stats show active agents, tasks, swarms
- [x] **JAR-04**: Capabilities coverage meter (total vs implemented)
- [x] **JAR-05**: Voice command input sends text to Zeus and shows response
- [x] **JAR-06**: Workflow feed shows recent Zeus pipeline executions

### Zeus/Olympus Page
- [x] **ZEUS-01**: Zeus card shows real status, uptime, memory, provider, model
- [x] **ZEUS-02**: Poseidon card shows connection status, client count
- [x] **ZEUS-03**: Hades card shows agency count, revenue engines, MRR
- [x] **ZEUS-04**: Provider grid shows all 15 LLM providers with health status
- [x] **ZEUS-05**: "Make Call" quick action works
- [x] **ZEUS-06**: Agencies list shows real AIOC departments

### Health
- [x] **HLT-01**: Health dashboard shows system health checks (DB, Redis, adapters)
- [x] **HLT-02**: Provider health shows each LLM provider status (green/yellow/red)
- [x] **HLT-03**: "Reset Circuits" button resets circuit breakers via Zeus API
- [x] **HLT-04**: Memory/CPU/Disk gauges show real VPS metrics

### Jobs
- [x] **JOB-01**: Job queue table shows pending/active/completed/failed jobs
- [x] **JOB-02**: Retry button re-queues failed jobs
- [x] **JOB-03**: Clear button removes completed jobs
- [x] **JOB-04**: Job detail shows input, output, duration, error

### Logs
- [x] **LOG-01**: Real-time log viewer with auto-scroll
- [x] **LOG-02**: Filter by log level (info, warn, error, debug)
- [x] **LOG-03**: Search/filter logs by text
- [x] **LOG-04**: Timestamp display and relative time

### Crons
- [x] **CRON-01**: List all 29 crons with name, schedule, last run, next run, status
- [x] **CRON-02**: Enable/disable toggle per cron
- [x] **CRON-03**: "Run Now" button triggers manual execution
- [x] **CRON-04**: Run history shows last 10 runs with success/fail

### Auto Debugger
- [x] **DBG-01**: Running/stopped status badge from live API
- [x] **DBG-02**: Fix history table with file, description, tier, status
- [x] **DBG-03**: "Trigger Sweep" button POSTs to Zeus API
- [x] **DBG-04**: Digest viewer shows nightly reports

### Intelligence Pages
- [x] **IND-01**: Industry domination shows current target with real research data
- [x] **IND-02**: Economic hitman shows real displacement scores from VPS
- [x] **IND-03**: Acquisition shows KPI cards with real data
- [x] **IND-04**: Benchmarks shows real Agent Gym + PipeBench nightly scores

### Utility Pages
- [x] **BILL-01**: Billing page shows real client list, MRR, invoices from Zeus
- [x] **OUT-01**: Outreach page shows real campaign data from Zeus
- [x] **VID-01**: Video forge shows render queue and project list from Zeus
- [x] **CONN-01**: Connectors page shows integration status with real auth state
- [x] **TMPL-01**: Template editor loads, edits, saves, and previews email templates
- [x] **EXOD-01**: Exodus migration wizard connects to real platform APIs
- [x] **SCAN-01**: Scans page loads and displays archived scan HTML files
- [x] **CGRAPH-01**: Code graph renders interactive 3D force graph
- [x] **ADMIN-01**: Admin page shows feature flags with real toggle functionality
- [x] **STREE-01**: Skill tree renders interactive dependency visualization
- [x] **CDASH-01**: Client dashboard shows client-facing portal view

## v2 Requirements

- Mobile responsive optimization
- Real-time WebSocket updates (currently polling)
- Multi-user auth with roles
- Custom dashboard layouts per user

## Out of Scope

| Feature | Reason |
|---------|--------|
| New Zeus engine APIs | Engine already has 55+ API surfaces — use existing |
| UI redesign | Design system is established and consistent |
| Local database | All data via Zeus VPS proxy |
| Mobile app | Web-first |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DASH-01 | Phase 1 | Complete |
| DASH-02 | Phase 1 | Complete |
| DASH-03 | Phase 1 | Complete |
| DASH-04 | Phase 1 | Complete |
| DASH-05 | Phase 1 | Complete |
| DASH-06 | Phase 1 | Complete |
| DASH-07 | Phase 1 | Complete |
| CRM-01 | Phase 2 | Complete |
| CRM-02 | Phase 2 | Complete |
| CRM-03 | Phase 2 | Complete |
| CRM-04 | Phase 2 | Complete |
| CRM-05 | Phase 2 | Complete |
| CRM-06 | Phase 2 | Complete |
| CRM-07 | Phase 2 | Complete |
| CRM-08 | Phase 2 | Complete |
| WF-01 | Phase 3 | Complete |
| WF-02 | Phase 3 | Complete |
| WF-03 | Phase 3 | Complete |
| WF-04 | Phase 3 | Complete |
| WF-05 | Phase 3 | Complete |
| WF-06 | Phase 3 | Complete |
| WF-07 | Phase 3 | Complete |
| WF-08 | Phase 3 | Complete |
| PLAT-01 | Phase 4 | Complete |
| PLAT-02 | Phase 4 | Complete |
| PLAT-03 | Phase 4 | Complete |
| PLAT-04 | Phase 4 | Complete |
| PLAT-05 | Phase 4 | Complete |
| PLAT-06 | Phase 4 | Complete |
| PLAT-07 | Phase 4 | Complete |
| PLAT-08 | Phase 4 | Complete |
| CALL-01 | Phase 5 | Complete |
| CALL-02 | Phase 5 | Complete |
| CALL-03 | Phase 5 | Complete |
| CALL-04 | Phase 5 | Complete |
| CALL-05 | Phase 5 | Complete |
| CALL-06 | Phase 5 | Complete |
| SKL-01 | Phase 5 | Complete |
| SKL-02 | Phase 5 | Complete |
| SKL-03 | Phase 5 | Complete |
| SKL-04 | Phase 5 | Complete |
| SKL-05 | Phase 5 | Complete |
| PB-01 | Phase 5 | Complete |
| PB-02 | Phase 5 | Complete |
| PB-03 | Phase 5 | Complete |
| PB-04 | Phase 5 | Complete |
| PB-05 | Phase 5 | Complete |
| PB-06 | Phase 5 | Complete |
| JAR-01 | Phase 6 | Complete |
| JAR-02 | Phase 6 | Complete |
| JAR-03 | Phase 6 | Complete |
| JAR-04 | Phase 6 | Complete |
| JAR-05 | Phase 6 | Complete |
| JAR-06 | Phase 6 | Complete |
| ZEUS-01 | Phase 6 | Complete |
| ZEUS-02 | Phase 6 | Complete |
| ZEUS-03 | Phase 6 | Complete |
| ZEUS-04 | Phase 6 | Complete |
| ZEUS-05 | Phase 6 | Complete |
| ZEUS-06 | Phase 6 | Complete |
| HLT-01 | Phase 6 | Complete |
| HLT-02 | Phase 6 | Complete |
| HLT-03 | Phase 6 | Complete |
| HLT-04 | Phase 6 | Complete |
| JOB-01 | Phase 7 | Complete |
| JOB-02 | Phase 7 | Complete |
| JOB-03 | Phase 7 | Complete |
| JOB-04 | Phase 7 | Complete |
| LOG-01 | Phase 7 | Complete |
| LOG-02 | Phase 7 | Complete |
| LOG-03 | Phase 7 | Complete |
| LOG-04 | Phase 7 | Complete |
| CRON-01 | Phase 7 | Complete |
| CRON-02 | Phase 7 | Complete |
| CRON-03 | Phase 7 | Complete |
| CRON-04 | Phase 7 | Complete |
| DBG-01 | Phase 7 | Complete |
| DBG-02 | Phase 7 | Complete |
| DBG-03 | Phase 7 | Complete |
| DBG-04 | Phase 7 | Complete |
| IND-01 | Phase 8 | Complete |
| IND-02 | Phase 8 | Complete |
| IND-03 | Phase 8 | Complete |
| IND-04 | Phase 8 | Complete |
| BILL-01 | Phase 8 | Complete |
| OUT-01 | Phase 8 | Complete |
| VID-01 | Phase 8 | Complete |
| CONN-01 | Phase 8 | Complete |
| TMPL-01 | Phase 8 | Complete |
| EXOD-01 | Phase 8 | Complete |
| SCAN-01 | Phase 8 | Complete |
| CGRAPH-01 | Phase 8 | Complete |
| ADMIN-01 | Phase 8 | Complete |
| STREE-01 | Phase 8 | Complete |
| CDASH-01 | Phase 8 | Complete |

**Coverage:**
- v1 requirements: 86 total
- Mapped to phases: 86
- Unmapped: 0

---
*Requirements defined: 2026-03-18*
*Traceability updated: 2026-03-18 (roadmap created)*
