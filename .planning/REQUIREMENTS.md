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
- [ ] **CRM-08**: Campaign detail shows touchpoint timeline and per-lead engagement

### Workflows
- [ ] **WF-01**: Workflow list shows saved workflows with CRUD (create, edit, duplicate, delete)
- [ ] **WF-02**: Workflow editor: drag-and-drop nodes from palette onto canvas
- [ ] **WF-03**: Workflow editor: connect nodes with edges, configure each node's settings
- [ ] **WF-04**: Workflow save persists to storage (load on revisit)
- [x] **WF-05**: Workflow deploy sends to Zeus engine for execution
- [ ] **WF-06**: Email nodes show HTML preview with rendered template
- [ ] **WF-07**: Node validation checks all required fields before deploy
- [x] **WF-08**: Industry toggle changes templates across all nodes

### Platform (App Builder)
- [ ] **PLAT-01**: Template gallery shows 8+ starter templates
- [ ] **PLAT-02**: Chat input generates real website code via Anthropic API
- [ ] **PLAT-03**: Live preview renders generated HTML/CSS/JS in iframe
- [ ] **PLAT-04**: File tree shows generated project structure
- [ ] **PLAT-05**: Version history saves and restores previous generations
- [ ] **PLAT-06**: Deploy button deploys to Vercel
- [ ] **PLAT-07**: Screenshot-to-code converts uploaded image to code
- [ ] **PLAT-08**: Clone site clones existing URL into editable project

### Calling
- [ ] **CALL-01**: Call history table shows real calls with duration, status, recording link
- [ ] **CALL-02**: "Make Call" button initiates real outbound call via VAPI/Twilio
- [ ] **CALL-03**: Contact management: add, edit, delete, import contacts
- [ ] **CALL-04**: Voice profile management: create/edit VAPI agent profiles
- [ ] **CALL-05**: Campaign calling: bulk call campaigns with script and progress tracking
- [ ] **CALL-06**: Voice config: select voice provider, voice ID, NEPQ settings

### Skills
- [ ] **SKL-01**: Skills page lists all 739 skills with search, filter by category
- [ ] **SKL-02**: Skill detail page shows SKILL.md content, triggers, config
- [ ] **SKL-03**: "Test Skill" button executes skill via Zeus and shows result
- [ ] **SKL-04**: Skill upload (new skill) creates SKILL.md + run.js via form
- [ ] **SKL-05**: Skill tree visualization shows dependency graph

### Playbooks
- [ ] **PB-01**: Playbook grid shows all 5 playbooks (10K-50K) with real campaign stats
- [ ] **PB-02**: Playbook detail shows full touchpoint timeline (per-day view)
- [ ] **PB-03**: Email template preview renders real branded HTML with variable substitution
- [ ] **PB-04**: Variable editor updates preview in real-time
- [ ] **PB-05**: Launch wizard collects leads/industry/config and POSTs to Zeus API
- [ ] **PB-06**: Active campaign dashboard shows progress, revenue, engagement per lead

### JARVIS
- [ ] **JAR-01**: System vitals display (CPU, memory, disk, uptime) with real VPS data
- [ ] **JAR-02**: Threat indicator shows crash guardian mode, active alerts
- [ ] **JAR-03**: Swarm stats show active agents, tasks, swarms
- [ ] **JAR-04**: Capabilities coverage meter (total vs implemented)
- [ ] **JAR-05**: Voice command input sends text to Zeus and shows response
- [ ] **JAR-06**: Workflow feed shows recent Zeus pipeline executions

### Zeus/Olympus Page
- [ ] **ZEUS-01**: Zeus card shows real status, uptime, memory, provider, model
- [ ] **ZEUS-02**: Poseidon card shows connection status, client count
- [ ] **ZEUS-03**: Hades card shows agency count, revenue engines, MRR
- [ ] **ZEUS-04**: Provider grid shows all 15 LLM providers with health status
- [ ] **ZEUS-05**: "Make Call" quick action works
- [ ] **ZEUS-06**: Agencies list shows real AIOC departments

### Health
- [ ] **HLT-01**: Health dashboard shows system health checks (DB, Redis, adapters)
- [ ] **HLT-02**: Provider health shows each LLM provider status (green/yellow/red)
- [ ] **HLT-03**: "Reset Circuits" button resets circuit breakers via Zeus API
- [ ] **HLT-04**: Memory/CPU/Disk gauges show real VPS metrics

### Jobs
- [ ] **JOB-01**: Job queue table shows pending/active/completed/failed jobs
- [ ] **JOB-02**: Retry button re-queues failed jobs
- [ ] **JOB-03**: Clear button removes completed jobs
- [ ] **JOB-04**: Job detail shows input, output, duration, error

### Logs
- [ ] **LOG-01**: Real-time log viewer with auto-scroll
- [ ] **LOG-02**: Filter by log level (info, warn, error, debug)
- [ ] **LOG-03**: Search/filter logs by text
- [ ] **LOG-04**: Timestamp display and relative time

### Crons
- [ ] **CRON-01**: List all 29 crons with name, schedule, last run, next run, status
- [ ] **CRON-02**: Enable/disable toggle per cron
- [ ] **CRON-03**: "Run Now" button triggers manual execution
- [ ] **CRON-04**: Run history shows last 10 runs with success/fail

### Auto Debugger
- [ ] **DBG-01**: Running/stopped status badge from live API
- [ ] **DBG-02**: Fix history table with file, description, tier, status
- [ ] **DBG-03**: "Trigger Sweep" button POSTs to Zeus API
- [ ] **DBG-04**: Digest viewer shows nightly reports

### Intelligence Pages
- [ ] **IND-01**: Industry domination shows current target with real research data
- [ ] **IND-02**: Economic hitman shows real displacement scores from VPS
- [ ] **IND-03**: Acquisition shows KPI cards with real data
- [ ] **IND-04**: Benchmarks shows real Agent Gym + PipeBench nightly scores

### Utility Pages
- [ ] **BILL-01**: Billing page shows real client list, MRR, invoices from Zeus
- [ ] **OUT-01**: Outreach page shows real campaign data from Zeus
- [ ] **VID-01**: Video forge shows render queue and project list from Zeus
- [ ] **CONN-01**: Connectors page shows integration status with real auth state
- [ ] **TMPL-01**: Template editor loads, edits, saves, and previews email templates
- [ ] **EXOD-01**: Exodus migration wizard connects to real platform APIs
- [ ] **SCAN-01**: Scans page loads and displays archived scan HTML files
- [ ] **CGRAPH-01**: Code graph renders interactive 3D force graph
- [ ] **ADMIN-01**: Admin page shows feature flags with real toggle functionality
- [ ] **STREE-01**: Skill tree renders interactive dependency visualization
- [ ] **CDASH-01**: Client dashboard shows client-facing portal view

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
| CRM-08 | Phase 2 | Pending |
| WF-01 | Phase 3 | Pending |
| WF-02 | Phase 3 | Pending |
| WF-03 | Phase 3 | Pending |
| WF-04 | Phase 3 | Pending |
| WF-05 | Phase 3 | Complete |
| WF-06 | Phase 3 | Pending |
| WF-07 | Phase 3 | Pending |
| WF-08 | Phase 3 | Complete |
| PLAT-01 | Phase 4 | Pending |
| PLAT-02 | Phase 4 | Pending |
| PLAT-03 | Phase 4 | Pending |
| PLAT-04 | Phase 4 | Pending |
| PLAT-05 | Phase 4 | Pending |
| PLAT-06 | Phase 4 | Pending |
| PLAT-07 | Phase 4 | Pending |
| PLAT-08 | Phase 4 | Pending |
| CALL-01 | Phase 5 | Pending |
| CALL-02 | Phase 5 | Pending |
| CALL-03 | Phase 5 | Pending |
| CALL-04 | Phase 5 | Pending |
| CALL-05 | Phase 5 | Pending |
| CALL-06 | Phase 5 | Pending |
| SKL-01 | Phase 5 | Pending |
| SKL-02 | Phase 5 | Pending |
| SKL-03 | Phase 5 | Pending |
| SKL-04 | Phase 5 | Pending |
| SKL-05 | Phase 5 | Pending |
| PB-01 | Phase 5 | Pending |
| PB-02 | Phase 5 | Pending |
| PB-03 | Phase 5 | Pending |
| PB-04 | Phase 5 | Pending |
| PB-05 | Phase 5 | Pending |
| PB-06 | Phase 5 | Pending |
| JAR-01 | Phase 6 | Pending |
| JAR-02 | Phase 6 | Pending |
| JAR-03 | Phase 6 | Pending |
| JAR-04 | Phase 6 | Pending |
| JAR-05 | Phase 6 | Pending |
| JAR-06 | Phase 6 | Pending |
| ZEUS-01 | Phase 6 | Pending |
| ZEUS-02 | Phase 6 | Pending |
| ZEUS-03 | Phase 6 | Pending |
| ZEUS-04 | Phase 6 | Pending |
| ZEUS-05 | Phase 6 | Pending |
| ZEUS-06 | Phase 6 | Pending |
| HLT-01 | Phase 6 | Pending |
| HLT-02 | Phase 6 | Pending |
| HLT-03 | Phase 6 | Pending |
| HLT-04 | Phase 6 | Pending |
| JOB-01 | Phase 7 | Pending |
| JOB-02 | Phase 7 | Pending |
| JOB-03 | Phase 7 | Pending |
| JOB-04 | Phase 7 | Pending |
| LOG-01 | Phase 7 | Pending |
| LOG-02 | Phase 7 | Pending |
| LOG-03 | Phase 7 | Pending |
| LOG-04 | Phase 7 | Pending |
| CRON-01 | Phase 7 | Pending |
| CRON-02 | Phase 7 | Pending |
| CRON-03 | Phase 7 | Pending |
| CRON-04 | Phase 7 | Pending |
| DBG-01 | Phase 7 | Pending |
| DBG-02 | Phase 7 | Pending |
| DBG-03 | Phase 7 | Pending |
| DBG-04 | Phase 7 | Pending |
| IND-01 | Phase 8 | Pending |
| IND-02 | Phase 8 | Pending |
| IND-03 | Phase 8 | Pending |
| IND-04 | Phase 8 | Pending |
| BILL-01 | Phase 8 | Pending |
| OUT-01 | Phase 8 | Pending |
| VID-01 | Phase 8 | Pending |
| CONN-01 | Phase 8 | Pending |
| TMPL-01 | Phase 8 | Pending |
| EXOD-01 | Phase 8 | Pending |
| SCAN-01 | Phase 8 | Pending |
| CGRAPH-01 | Phase 8 | Pending |
| ADMIN-01 | Phase 8 | Pending |
| STREE-01 | Phase 8 | Pending |
| CDASH-01 | Phase 8 | Pending |

**Coverage:**
- v1 requirements: 86 total
- Mapped to phases: 86
- Unmapped: 0

---
*Requirements defined: 2026-03-18*
*Traceability updated: 2026-03-18 (roadmap created)*
