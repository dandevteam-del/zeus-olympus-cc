// Zeus Workflow Builder — Type System & Node Catalog
// Maps to Zeus backend: workflow-builder.ts, campaign-engine.ts, outreach-automations.ts

export type NodeCategory =
  | 'triggers'
  | 'crm'
  | 'communication'
  | 'ai'
  | 'logic'
  | 'timing'
  | 'data'
  | 'internal'
  | 'reporting'
  | 'approval'

export interface NodeDefinition {
  type: string
  label: string
  category: NodeCategory
  icon: string
  color: string
  description: string
  configSchema: ConfigField[]
  defaultConfig: Record<string, any>
}

export interface ConfigField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'number' | 'toggle' | 'tokens' | 'json' | 'delay' | 'condition'
  placeholder?: string
  options?: { value: string; label: string }[]
  required?: boolean
  defaultValue?: any
}

export interface WorkflowNode {
  id: string
  type: string
  label: string
  config: Record<string, any>
  position: { x: number; y: number }
}

export interface WorkflowEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
  label?: string
  condition?: string
}

export interface Workflow {
  id: string
  name: string
  description?: string
  status: 'draft' | 'active' | 'paused' | 'archived'
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  campaignId?: string
  industry?: string
  createdAt: string
  updatedAt: string
  version: number
}

export const INDUSTRIES = [
  'roofing', 'hvac', 'dental', 'insurance', 'real-estate', 'legal',
  'plumbing', 'auto-body', 'barbershops', 'restaurants', 'med-spas',
  'contractors', 'dispensary',
] as const

export type Industry = typeof INDUSTRIES[number]

export interface WorkflowRun {
  id: string
  workflowId: string
  status: 'running' | 'completed' | 'failed' | 'cancelled'
  startedAt: string
  completedAt?: string
  steps: WorkflowRunStep[]
  contact?: { name: string; email: string }
  error?: string
}

export interface WorkflowRunStep {
  nodeId: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped'
  startedAt?: string
  completedAt?: string
  input?: any
  output?: any
  error?: string
}

// Category metadata
export const CATEGORY_META: Record<NodeCategory, { label: string; icon: string; color: string }> = {
  triggers:      { label: 'Triggers',        icon: '⚡', color: '#f59e0b' },
  crm:           { label: 'CRM',             icon: '👤', color: '#3b82f6' },
  communication: { label: 'Communication',   icon: '💬', color: '#10b981' },
  ai:            { label: 'AI / Agent',       icon: '🧠', color: '#8b5cf6' },
  logic:         { label: 'Logic',           icon: '🔀', color: '#6366f1' },
  timing:        { label: 'Timing',          icon: '⏱️', color: '#f97316' },
  data:          { label: 'Data',            icon: '📊', color: '#06b6d4' },
  internal:      { label: 'Internal Tools',  icon: '🔧', color: '#64748b' },
  reporting:     { label: 'Reporting',       icon: '📈', color: '#14b8a6' },
  approval:      { label: 'Human Approval',  icon: '✋', color: '#ec4899' },
}

// Dynamic token variables available in message templates
export const TEMPLATE_TOKENS = [
  { token: '{{first_name}}', label: 'First Name' },
  { token: '{{last_name}}', label: 'Last Name' },
  { token: '{{full_name}}', label: 'Full Name' },
  { token: '{{email}}', label: 'Email' },
  { token: '{{phone}}', label: 'Phone' },
  { token: '{{company}}', label: 'Company' },
  { token: '{{industry}}', label: 'Industry' },
  { token: '{{title}}', label: 'Job Title' },
  { token: '{{pipeline_stage}}', label: 'Pipeline Stage' },
  { token: '{{last_contacted_at}}', label: 'Last Contacted' },
  { token: '{{campaign_name}}', label: 'Campaign Name' },
  { token: '{{assigned_rep}}', label: 'Assigned Rep' },
  { token: '{{custom.field}}', label: 'Custom Field' },
]

// Full node catalog — maps to Zeus backend services
export const NODE_CATALOG: NodeDefinition[] = [
  // ── TRIGGERS ──
  {
    type: 'trigger_new_lead',
    label: 'New Lead Created',
    category: 'triggers',
    icon: '⚡',
    color: '#f59e0b',
    description: 'Fires when a new lead enters the CRM',
    configSchema: [
      { key: 'source', label: 'Lead Source', type: 'select', options: [
        { value: 'any', label: 'Any Source' },
        { value: 'apollo', label: 'Apollo' },
        { value: 'linkedin', label: 'LinkedIn' },
        { value: 'website', label: 'Website' },
        { value: 'referral', label: 'Referral' },
        { value: 'cold_email', label: 'Cold Email Reply' },
      ]},
      { key: 'campaign', label: 'Campaign Filter', type: 'text', placeholder: 'All campaigns' },
    ],
    defaultConfig: { source: 'any' },
  },
  {
    type: 'trigger_stage_change',
    label: 'Pipeline Stage Changed',
    category: 'triggers',
    icon: '📋',
    color: '#f59e0b',
    description: 'Fires when a lead moves to a new pipeline stage',
    configSchema: [
      { key: 'from_stage', label: 'From Stage', type: 'select', options: [
        { value: 'any', label: 'Any' }, { value: 'new', label: 'New' },
        { value: 'contacted', label: 'Contacted' }, { value: 'replied', label: 'Replied' },
        { value: 'interested', label: 'Interested' }, { value: 'demo_booked', label: 'Demo Booked' },
      ]},
      { key: 'to_stage', label: 'To Stage', type: 'select', options: [
        { value: 'any', label: 'Any' }, { value: 'contacted', label: 'Contacted' },
        { value: 'replied', label: 'Replied' }, { value: 'interested', label: 'Interested' },
        { value: 'demo_booked', label: 'Demo Booked' }, { value: 'closed_won', label: 'Closed Won' },
        { value: 'closed_lost', label: 'Closed Lost' },
      ]},
    ],
    defaultConfig: { from_stage: 'any', to_stage: 'any' },
  },
  {
    type: 'trigger_webhook',
    label: 'Webhook Received',
    category: 'triggers',
    icon: '🔗',
    color: '#f59e0b',
    description: 'Fires on incoming webhook POST',
    configSchema: [
      { key: 'path', label: 'Webhook Path', type: 'text', placeholder: '/hooks/my-trigger', required: true },
    ],
    defaultConfig: { path: '' },
  },
  {
    type: 'trigger_schedule',
    label: 'Scheduled Trigger',
    category: 'triggers',
    icon: '🕐',
    color: '#f59e0b',
    description: 'Fires on a cron schedule',
    configSchema: [
      { key: 'schedule', label: 'Cron Expression', type: 'text', placeholder: '0 9 * * 1-5', required: true },
      { key: 'timezone', label: 'Timezone', type: 'select', options: [
        { value: 'America/New_York', label: 'Eastern' },
        { value: 'America/Chicago', label: 'Central' },
        { value: 'America/Los_Angeles', label: 'Pacific' },
        { value: 'UTC', label: 'UTC' },
      ]},
    ],
    defaultConfig: { schedule: '0 9 * * 1-5', timezone: 'America/New_York' },
  },
  {
    type: 'trigger_manual',
    label: 'Manual Trigger',
    category: 'triggers',
    icon: '▶️',
    color: '#f59e0b',
    description: 'Run manually from the UI',
    configSchema: [],
    defaultConfig: {},
  },
  {
    type: 'trigger_missed_call',
    label: 'Missed Call',
    category: 'triggers',
    icon: '📞',
    color: '#f59e0b',
    description: 'Fires when a call is missed',
    configSchema: [],
    defaultConfig: {},
  },
  {
    type: 'trigger_form_submit',
    label: 'Form Submitted',
    category: 'triggers',
    icon: '📝',
    color: '#f59e0b',
    description: 'Fires when a web form is submitted',
    configSchema: [
      { key: 'form_id', label: 'Form ID', type: 'text', placeholder: 'Any form' },
    ],
    defaultConfig: {},
  },
  {
    type: 'trigger_appointment',
    label: 'Appointment Booked',
    category: 'triggers',
    icon: '📅',
    color: '#f59e0b',
    description: 'Fires when a Cal.com appointment is booked',
    configSchema: [
      { key: 'event_type', label: 'Event Type', type: 'text', placeholder: 'Any event type' },
    ],
    defaultConfig: {},
  },

  // ── CRM ──
  {
    type: 'crm_create_contact',
    label: 'Create Contact',
    category: 'crm',
    icon: '➕',
    color: '#3b82f6',
    description: 'Create a new contact in the CRM',
    configSchema: [
      { key: 'first_name', label: 'First Name', type: 'tokens', placeholder: '{{first_name}}' },
      { key: 'last_name', label: 'Last Name', type: 'tokens', placeholder: '{{last_name}}' },
      { key: 'email', label: 'Email', type: 'tokens', placeholder: '{{email}}' },
      { key: 'phone', label: 'Phone', type: 'tokens', placeholder: '{{phone}}' },
      { key: 'company', label: 'Company', type: 'tokens', placeholder: '{{company}}' },
    ],
    defaultConfig: {},
  },
  {
    type: 'crm_update_contact',
    label: 'Update Contact',
    category: 'crm',
    icon: '✏️',
    color: '#3b82f6',
    description: 'Update contact fields',
    configSchema: [
      { key: 'field', label: 'Field to Update', type: 'select', options: [
        { value: 'stage', label: 'Pipeline Stage' },
        { value: 'owner', label: 'Assigned Owner' },
        { value: 'company', label: 'Company' },
        { value: 'industry', label: 'Industry' },
        { value: 'custom', label: 'Custom Field' },
      ]},
      { key: 'value', label: 'New Value', type: 'tokens' },
    ],
    defaultConfig: { field: 'stage' },
  },
  {
    type: 'crm_add_tag',
    label: 'Add Tag',
    category: 'crm',
    icon: '🏷️',
    color: '#3b82f6',
    description: 'Add a tag to the contact',
    configSchema: [
      { key: 'tag', label: 'Tag Name', type: 'text', required: true, placeholder: 'hot-lead' },
    ],
    defaultConfig: {},
  },
  {
    type: 'crm_move_stage',
    label: 'Move Pipeline Stage',
    category: 'crm',
    icon: '📊',
    color: '#3b82f6',
    description: 'Move lead to a different pipeline stage',
    configSchema: [
      { key: 'stage', label: 'Target Stage', type: 'select', required: true, options: [
        { value: 'contacted', label: 'Contacted' }, { value: 'replied', label: 'Replied' },
        { value: 'interested', label: 'Interested' }, { value: 'demo_booked', label: 'Demo Booked' },
        { value: 'closed_won', label: 'Closed Won' }, { value: 'closed_lost', label: 'Closed Lost' },
      ]},
    ],
    defaultConfig: { stage: 'contacted' },
  },
  {
    type: 'crm_add_campaign',
    label: 'Add to Campaign',
    category: 'crm',
    icon: '📢',
    color: '#3b82f6',
    description: 'Enroll contact in a campaign',
    configSchema: [
      { key: 'campaign_id', label: 'Campaign', type: 'text', required: true },
    ],
    defaultConfig: {},
  },
  {
    type: 'crm_create_task',
    label: 'Create Task',
    category: 'crm',
    icon: '✅',
    color: '#3b82f6',
    description: 'Create a task for follow-up',
    configSchema: [
      { key: 'title', label: 'Task Title', type: 'tokens', required: true },
      { key: 'due_in', label: 'Due In (hours)', type: 'number', defaultValue: 24 },
      { key: 'assignee', label: 'Assign To', type: 'text' },
    ],
    defaultConfig: { due_in: 24 },
  },

  // ── COMMUNICATION ──
  {
    type: 'send_sms',
    label: 'Send SMS',
    category: 'communication',
    icon: '💬',
    color: '#10b981',
    description: 'Send an SMS to the contact via Twilio',
    configSchema: [
      { key: 'to', label: 'To Number', type: 'tokens', placeholder: '{{phone}}' },
      { key: 'body', label: 'Message Body', type: 'textarea', required: true,
        placeholder: 'Hey {{first_name}}, thanks for your interest in...' },
    ],
    defaultConfig: { to: '{{phone}}' },
  },
  {
    type: 'send_email',
    label: 'Send Email',
    category: 'communication',
    icon: '📧',
    color: '#10b981',
    description: 'Send an email via the Zeus mailer',
    configSchema: [
      { key: 'to', label: 'To Email', type: 'tokens', placeholder: '{{email}}' },
      { key: 'subject', label: 'Subject', type: 'tokens', required: true,
        placeholder: '{{first_name}}, quick question about {{company}}' },
      { key: 'body', label: 'Email Body', type: 'textarea', required: true },
      { key: 'template', label: 'Template', type: 'select', options: [
        { value: 'none', label: 'No Template' },
        { value: 'cold_outreach', label: 'Cold Outreach' },
        { value: 'follow_up', label: 'Follow Up' },
        { value: 'booking_confirmation', label: 'Booking Confirmation' },
        { value: 'proposal', label: 'Proposal' },
      ]},
    ],
    defaultConfig: { to: '{{email}}', template: 'none' },
  },
  {
    type: 'queue_call',
    label: 'Queue Outbound Call',
    category: 'communication',
    icon: '📞',
    color: '#10b981',
    description: 'Queue a call via Twilio/VAPI',
    configSchema: [
      { key: 'to', label: 'Phone Number', type: 'tokens', placeholder: '{{phone}}' },
      { key: 'script', label: 'Call Script', type: 'textarea',
        placeholder: 'Opening: "Hi {{first_name}}, this is Zeus from OpulentBots..."' },
      { key: 'voice_provider', label: 'Voice Provider', type: 'select', options: [
        { value: 'twilio', label: 'Twilio (Internal)' },
        { value: 'vapi', label: 'VAPI' },
      ]},
      { key: 'vapi_assistant_id', label: 'VAPI Assistant ID', type: 'text', placeholder: 'asst_...' },
      { key: 'call_type', label: 'Call Type', type: 'select', options: [
        { value: 'outbound', label: 'Outbound' },
        { value: 'inbound', label: 'Inbound' },
      ]},
      { key: 'recording', label: 'Record Call', type: 'toggle', defaultValue: false },
      { key: 'max_duration', label: 'Max Duration (min)', type: 'number', defaultValue: 30 },
    ],
    defaultConfig: { to: '{{phone}}', voice_provider: 'twilio', call_type: 'outbound', recording: false, max_duration: 30 },
  },
  {
    type: 'send_notification',
    label: 'Internal Notification',
    category: 'communication',
    icon: '🔔',
    color: '#10b981',
    description: 'Send a notification to the team',
    configSchema: [
      { key: 'channel', label: 'Channel', type: 'select', options: [
        { value: 'telegram', label: 'Telegram' },
        { value: 'email', label: 'Email' },
        { value: 'webhook', label: 'Webhook' },
      ]},
      { key: 'message', label: 'Message', type: 'textarea', required: true },
    ],
    defaultConfig: { channel: 'telegram' },
  },
  {
    type: 'send_webhook',
    label: 'Send Webhook',
    category: 'communication',
    icon: '🔗',
    color: '#10b981',
    description: 'POST data to an external URL',
    configSchema: [
      { key: 'url', label: 'Webhook URL', type: 'text', required: true },
      { key: 'payload', label: 'JSON Payload', type: 'json' },
      { key: 'method', label: 'Method', type: 'select', options: [
        { value: 'POST', label: 'POST' }, { value: 'PUT', label: 'PUT' },
      ]},
    ],
    defaultConfig: { method: 'POST' },
  },

  // ── AI / AGENT ──
  {
    type: 'ai_generate_sms',
    label: 'AI Generate SMS',
    category: 'ai',
    icon: '🤖',
    color: '#8b5cf6',
    description: 'Generate personalized SMS using AI',
    configSchema: [
      { key: 'context', label: 'Context / Instructions', type: 'textarea',
        placeholder: 'Write a friendly follow-up SMS for {{first_name}} at {{company}}...' },
      { key: 'tone', label: 'Tone', type: 'select', options: [
        { value: 'professional', label: 'Professional' },
        { value: 'friendly', label: 'Friendly' },
        { value: 'urgent', label: 'Urgent' },
        { value: 'casual', label: 'Casual' },
      ]},
      { key: 'max_length', label: 'Max Characters', type: 'number', defaultValue: 160 },
    ],
    defaultConfig: { tone: 'professional', max_length: 160 },
  },
  {
    type: 'ai_generate_email',
    label: 'AI Generate Email',
    category: 'ai',
    icon: '🤖',
    color: '#8b5cf6',
    description: 'Generate personalized email using AI',
    configSchema: [
      { key: 'context', label: 'Context / Instructions', type: 'textarea' },
      { key: 'tone', label: 'Tone', type: 'select', options: [
        { value: 'professional', label: 'Professional' },
        { value: 'friendly', label: 'Friendly' },
        { value: 'urgent', label: 'Urgent' },
        { value: 'consultative', label: 'Consultative' },
      ]},
    ],
    defaultConfig: { tone: 'professional' },
  },
  {
    type: 'ai_score_lead',
    label: 'Score Lead',
    category: 'ai',
    icon: '📊',
    color: '#8b5cf6',
    description: 'AI-powered lead scoring based on profile and engagement',
    configSchema: [
      { key: 'model', label: 'Scoring Model', type: 'select', options: [
        { value: 'default', label: 'Default (Title + Domain + Engagement)' },
        { value: 'revenue', label: 'Revenue Potential' },
        { value: 'urgency', label: 'Urgency Detection' },
      ]},
      { key: 'threshold', label: 'Hot Lead Threshold', type: 'number', defaultValue: 80 },
    ],
    defaultConfig: { model: 'default', threshold: 80 },
  },
  {
    type: 'ai_best_action',
    label: 'Decide Best Action',
    category: 'ai',
    icon: '🎯',
    color: '#8b5cf6',
    description: 'AI determines the optimal next action for this lead',
    configSchema: [
      { key: 'context', label: 'Additional Context', type: 'textarea' },
    ],
    defaultConfig: {},
  },
  {
    type: 'ai_rewrite',
    label: 'AI Rewrite Content',
    category: 'ai',
    icon: '✨',
    color: '#8b5cf6',
    description: 'Rewrite content with AI optimization',
    configSchema: [
      { key: 'instruction', label: 'Rewrite Instruction', type: 'select', options: [
        { value: 'shorten', label: 'Make Shorter' },
        { value: 'personalize', label: 'More Personalized' },
        { value: 'urgent', label: 'More Urgent' },
        { value: 'friendly', label: 'More Friendly' },
        { value: 'professional', label: 'More Professional' },
        { value: 'convert', label: 'Optimize for Conversion' },
      ]},
    ],
    defaultConfig: { instruction: 'personalize' },
  },
  {
    type: 'ai_route_agent',
    label: 'Route to Agent',
    category: 'ai',
    icon: '🧭',
    color: '#8b5cf6',
    description: 'Route the lead to a specialized Zeus agent',
    configSchema: [
      { key: 'agent', label: 'Agent', type: 'select', required: true, options: [
        { value: 'sales', label: 'Sales Agent' },
        { value: 'support', label: 'Support Agent' },
        { value: 'onboarding', label: 'Onboarding Agent' },
        { value: 'finance', label: 'Finance Agent' },
        { value: 'research', label: 'Research Agent' },
        { value: 'custom', label: 'Custom Agent' },
      ]},
      { key: 'instructions', label: 'Agent Instructions', type: 'textarea' },
    ],
    defaultConfig: { agent: 'sales' },
  },

  // ── LOGIC ──
  {
    type: 'logic_if_else',
    label: 'If / Else',
    category: 'logic',
    icon: '🔀',
    color: '#6366f1',
    description: 'Branch workflow based on a condition',
    configSchema: [
      { key: 'field', label: 'Field', type: 'text', required: true, placeholder: 'stage' },
      { key: 'operator', label: 'Operator', type: 'select', options: [
        { value: 'equals', label: 'Equals' }, { value: 'not_equals', label: 'Not Equals' },
        { value: 'contains', label: 'Contains' }, { value: 'gt', label: 'Greater Than' },
        { value: 'lt', label: 'Less Than' }, { value: 'exists', label: 'Exists' },
        { value: 'not_exists', label: 'Does Not Exist' },
      ]},
      { key: 'value', label: 'Value', type: 'text' },
    ],
    defaultConfig: { operator: 'equals' },
  },
  {
    type: 'logic_switch',
    label: 'Switch',
    category: 'logic',
    icon: '🔀',
    color: '#6366f1',
    description: 'Multi-branch based on field value',
    configSchema: [
      { key: 'field', label: 'Field', type: 'text', required: true },
      { key: 'cases', label: 'Cases (JSON)', type: 'json', placeholder: '["new","contacted","replied"]' },
    ],
    defaultConfig: { cases: [] },
  },
  {
    type: 'logic_filter',
    label: 'Filter',
    category: 'logic',
    icon: '🔍',
    color: '#6366f1',
    description: 'Only continue if condition is met',
    configSchema: [
      { key: 'field', label: 'Field', type: 'text', required: true },
      { key: 'operator', label: 'Operator', type: 'select', options: [
        { value: 'equals', label: 'Equals' }, { value: 'not_equals', label: 'Not Equals' },
        { value: 'contains', label: 'Contains' }, { value: 'exists', label: 'Exists' },
      ]},
      { key: 'value', label: 'Value', type: 'text' },
    ],
    defaultConfig: { operator: 'equals' },
  },

  // ── TIMING ──
  {
    type: 'delay',
    label: 'Delay',
    category: 'timing',
    icon: '⏳',
    color: '#f97316',
    description: 'Wait for a specified duration',
    configSchema: [
      { key: 'amount', label: 'Amount', type: 'number', required: true, defaultValue: 1 },
      { key: 'unit', label: 'Unit', type: 'select', options: [
        { value: 'minutes', label: 'Minutes' }, { value: 'hours', label: 'Hours' },
        { value: 'days', label: 'Days' },
      ]},
    ],
    defaultConfig: { amount: 1, unit: 'hours' },
  },
  {
    type: 'delay_business_hours',
    label: 'Wait for Business Hours',
    category: 'timing',
    icon: '🏢',
    color: '#f97316',
    description: 'Wait until next business hours window',
    configSchema: [
      { key: 'start_hour', label: 'Start Hour', type: 'number', defaultValue: 9 },
      { key: 'end_hour', label: 'End Hour', type: 'number', defaultValue: 17 },
      { key: 'timezone', label: 'Timezone', type: 'select', options: [
        { value: 'America/New_York', label: 'Eastern' },
        { value: 'America/Chicago', label: 'Central' },
        { value: 'America/Los_Angeles', label: 'Pacific' },
      ]},
    ],
    defaultConfig: { start_hour: 9, end_hour: 17, timezone: 'America/New_York' },
  },
  {
    type: 'delay_schedule',
    label: 'Wait Until Date',
    category: 'timing',
    icon: '📅',
    color: '#f97316',
    description: 'Wait until a specific date/time',
    configSchema: [
      { key: 'datetime', label: 'Date/Time', type: 'text', placeholder: '2026-04-01T09:00:00' },
    ],
    defaultConfig: {},
  },

  // ── DATA ──
  {
    type: 'data_enrich',
    label: 'Enrich Lead',
    category: 'data',
    icon: '🔍',
    color: '#06b6d4',
    description: 'Enrich lead data from external sources',
    configSchema: [
      { key: 'sources', label: 'Sources', type: 'select', options: [
        { value: 'all', label: 'All Available' },
        { value: 'clearbit', label: 'Clearbit' },
        { value: 'hunter', label: 'Hunter.io' },
        { value: 'pdl', label: 'People Data Labs' },
      ]},
    ],
    defaultConfig: { sources: 'all' },
  },
  {
    type: 'data_transform',
    label: 'Transform Data',
    category: 'data',
    icon: '🔄',
    color: '#06b6d4',
    description: 'Transform or map data fields',
    configSchema: [
      { key: 'mapping', label: 'Field Mapping (JSON)', type: 'json' },
    ],
    defaultConfig: {},
  },
  {
    type: 'data_lookup',
    label: 'Lookup Contact',
    category: 'data',
    icon: '🔎',
    color: '#06b6d4',
    description: 'Search for an existing contact in the CRM',
    configSchema: [
      { key: 'by', label: 'Lookup By', type: 'select', options: [
        { value: 'email', label: 'Email' }, { value: 'phone', label: 'Phone' },
        { value: 'name', label: 'Name' },
      ]},
      { key: 'value', label: 'Value', type: 'tokens' },
    ],
    defaultConfig: { by: 'email' },
  },

  // ── INTERNAL TOOLS ──
  {
    type: 'tool_load_template',
    label: 'Load Prompt Template',
    category: 'internal',
    icon: '📄',
    color: '#64748b',
    description: 'Load a Zeus prompt template',
    configSchema: [
      { key: 'template', label: 'Template Name', type: 'text', required: true },
    ],
    defaultConfig: {},
  },
  {
    type: 'tool_trigger_automation',
    label: 'Trigger Automation',
    category: 'internal',
    icon: '⚙️',
    color: '#64748b',
    description: 'Trigger a built-in Zeus automation',
    configSchema: [
      { key: 'automation', label: 'Automation', type: 'select', required: true, options: [
        { value: 'blitz_outreach', label: 'Blitz Outreach (21-touch)' },
        { value: 'lead_follow_up', label: 'Lead Follow-Up' },
        { value: 'missed_call_textback', label: 'Missed Call Textback' },
        { value: 'pre_call_briefer', label: 'Pre-Call Briefer' },
        { value: 'appointment_booker', label: 'Appointment Booker' },
      ]},
    ],
    defaultConfig: {},
  },

  // ── REPORTING ──
  {
    type: 'report_log',
    label: 'Log Event',
    category: 'reporting',
    icon: '📝',
    color: '#14b8a6',
    description: 'Log a custom event for tracking',
    configSchema: [
      { key: 'event', label: 'Event Name', type: 'text', required: true },
      { key: 'data', label: 'Event Data', type: 'json' },
    ],
    defaultConfig: {},
  },
  {
    type: 'report_track_conversion',
    label: 'Track Conversion',
    category: 'reporting',
    icon: '📈',
    color: '#14b8a6',
    description: 'Track a conversion event',
    configSchema: [
      { key: 'type', label: 'Conversion Type', type: 'select', options: [
        { value: 'demo_booked', label: 'Demo Booked' },
        { value: 'deal_closed', label: 'Deal Closed' },
        { value: 'email_replied', label: 'Email Replied' },
        { value: 'custom', label: 'Custom' },
      ]},
      { key: 'value', label: 'Revenue Value', type: 'number' },
    ],
    defaultConfig: { type: 'demo_booked' },
  },

  // ── HUMAN APPROVAL ──
  {
    type: 'approval_required',
    label: 'Require Approval',
    category: 'approval',
    icon: '✋',
    color: '#ec4899',
    description: 'Pause workflow until a human approves',
    configSchema: [
      { key: 'approver', label: 'Approver', type: 'text', placeholder: 'admin' },
      { key: 'message', label: 'Approval Message', type: 'textarea' },
      { key: 'timeout_hours', label: 'Auto-approve After (hours)', type: 'number', defaultValue: 24 },
    ],
    defaultConfig: { timeout_hours: 24 },
  },
  {
    type: 'approval_review_message',
    label: 'Review Before Send',
    category: 'approval',
    icon: '👁️',
    color: '#ec4899',
    description: 'Hold outbound message for human review',
    configSchema: [
      { key: 'reviewer', label: 'Reviewer', type: 'text' },
    ],
    defaultConfig: {},
  },

  // ── VAPI CALL CONFIRMATION ──
  {
    type: 'vapi_call_confirmation',
    label: 'VAPI Call Confirmation',
    category: 'communication',
    icon: '📱',
    color: '#10b981',
    description: 'Check call result: answered, voicemail, failed, duration',
    configSchema: [
      { key: 'check_type', label: 'Check', type: 'select', required: true, options: [
        { value: 'answered', label: 'Answered' },
        { value: 'voicemail', label: 'Voicemail' },
        { value: 'failed', label: 'Failed' },
        { value: 'any', label: 'Any Result' },
      ]},
      { key: 'min_duration', label: 'Min Duration (sec)', type: 'number', defaultValue: 0 },
    ],
    defaultConfig: { check_type: 'any', min_duration: 0 },
  },

  // ── VOICELESS DROPS ──
  {
    type: 'voiceless_ringless_vm',
    label: 'Ringless Voicemail Drop',
    category: 'communication',
    icon: '🔇',
    color: '#10b981',
    description: 'Drop a voicemail without ringing the phone',
    configSchema: [
      { key: 'audio_url', label: 'Audio File URL', type: 'text', required: true, placeholder: 'https://...' },
      { key: 'to', label: 'To Phone', type: 'tokens', placeholder: '{{phone}}' },
    ],
    defaultConfig: { to: '{{phone}}' },
  },
  {
    type: 'voiceless_email_drop',
    label: 'Silent Email Drop',
    category: 'communication',
    icon: '📨',
    color: '#10b981',
    description: 'Send email without open tracking (stealth)',
    configSchema: [
      { key: 'template', label: 'Email Template', type: 'select', options: [
        { value: 'cold_outreach', label: 'Cold Outreach' },
        { value: 'follow_up', label: 'Follow Up' },
        { value: 'value_add', label: 'Value Add' },
        { value: 'breakup', label: 'Breakup Email' },
        { value: 'custom', label: 'Custom' },
      ]},
      { key: 'to', label: 'To Email', type: 'tokens', placeholder: '{{email}}' },
      { key: 'subject', label: 'Subject', type: 'tokens', placeholder: '{{first_name}}, quick note' },
      { key: 'body', label: 'Email Body', type: 'textarea' },
    ],
    defaultConfig: { to: '{{email}}', template: 'cold_outreach' },
  },
  {
    type: 'voiceless_sms_blast',
    label: 'Bulk SMS Blast',
    category: 'communication',
    icon: '📤',
    color: '#10b981',
    description: 'Bulk SMS without reply tracking',
    configSchema: [
      { key: 'message', label: 'Message', type: 'textarea', required: true, placeholder: 'Hey {{first_name}}...' },
      { key: 'segment', label: 'Audience Segment', type: 'select', options: [
        { value: 'all', label: 'All Contacts' },
        { value: 'hot_leads', label: 'Hot Leads' },
        { value: 'cold_leads', label: 'Cold Leads' },
        { value: 'recent_engaged', label: 'Recently Engaged' },
        { value: 'no_response', label: 'No Response' },
        { value: 'custom', label: 'Custom Segment' },
      ]},
    ],
    defaultConfig: { segment: 'all' },
  },

  // ── PLAYBOOK LINKING ──
  {
    type: 'link_playbook',
    label: 'Link Playbook',
    category: 'internal',
    icon: '🔗',
    color: '#64748b',
    description: 'Chain to another workflow/playbook when this one completes',
    configSchema: [
      { key: 'target_workflow_id', label: 'Target Workflow', type: 'text', required: true, placeholder: 'wf-...' },
      { key: 'pass_data', label: 'Pass Contact Data', type: 'toggle', defaultValue: true },
      { key: 'delay_minutes', label: 'Delay Before Start (min)', type: 'number', defaultValue: 0 },
    ],
    defaultConfig: { pass_data: true, delay_minutes: 0 },
  },
]

export function getNodeDefinition(type: string): NodeDefinition | undefined {
  return NODE_CATALOG.find(n => n.type === type)
}

export function getNodesByCategory(category: NodeCategory): NodeDefinition[] {
  return NODE_CATALOG.filter(n => n.category === category)
}
