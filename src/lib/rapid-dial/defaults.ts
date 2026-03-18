import type { FlowNode, ScriptConfig, VoiceConfig, PersonaConfig, CallConfig } from './schemas'

// ─── Default NEPQ Flow Nodes ───

export const NEPQ_DEFAULT_NODES: FlowNode[] = [
  {
    id: 'connect',
    name: 'Connection',
    systemPrompt: 'Build trust and disarm resistance. Be warm, curious, non-salesy. Use the prospect\'s name. Your goal is permission to continue the conversation.',
    questions: [
      'How are you doing today?',
      'I appreciate you picking up — do you have just a quick moment?',
    ],
    transitions: [
      { targetNodeId: 'engage_situation', condition: 'Prospect agrees to talk or asks what this is about' },
      { targetNodeId: 'reschedule', condition: 'Prospect says they are busy' },
      { targetNodeId: 'opt_out', condition: 'Prospect says not interested or asks to be removed' },
    ],
    maxTimeSeconds: 30,
    objectionHandlers: [],
  },
  {
    id: 'engage_situation',
    name: 'Engagement — Situation',
    systemPrompt: 'Gather facts about their current state. Ask open-ended questions. Listen actively and show genuine curiosity.',
    questions: [
      'Can you walk me through how you are currently handling {{topic}}?',
      'How long have you been dealing with that?',
    ],
    transitions: [
      { targetNodeId: 'engage_problem', condition: 'Enough context gathered about their situation' },
    ],
    maxTimeSeconds: 60,
    objectionHandlers: [],
  },
  {
    id: 'engage_problem',
    name: 'Engagement — Problem Awareness',
    systemPrompt: 'Open the emotional door to their pain. Probe deeper on pain points. Use a tone of genuine concern, not interrogation.',
    questions: [
      'What happens when that breaks down — who does it affect the most?',
      'How does that impact you personally?',
    ],
    transitions: [
      { targetNodeId: 'engage_solution', condition: 'Prospect expresses frustration or acknowledges a problem' },
    ],
    maxTimeSeconds: 60,
    objectionHandlers: [],
  },
  {
    id: 'engage_solution',
    name: 'Engagement — Solution Awareness',
    systemPrompt: 'Have them articulate what a fix would look like. Let them paint the picture of their ideal outcome.',
    questions: [
      'If you could wave a magic wand, what would the ideal solution look like?',
      'What would it mean for you if this was solved?',
    ],
    transitions: [
      { targetNodeId: 'transition', condition: 'Prospect describes desired outcome' },
    ],
    maxTimeSeconds: 45,
    objectionHandlers: [],
  },
  {
    id: 'transition',
    name: 'Transition — Consequences',
    systemPrompt: 'Help them visualize the cost of inaction. Let the prospect state consequences themselves. Create urgency without pressure.',
    questions: [
      'What do you think happens if this stays the same over the next 6 months?',
      'What is the real cost of not addressing this?',
    ],
    transitions: [
      { targetNodeId: 'present', condition: 'Prospect acknowledges consequences or urgency' },
    ],
    maxTimeSeconds: 45,
    objectionHandlers: [
      { trigger: 'I do not see the urgency', response: 'Acknowledge their perspective, then gently reference the problems they mentioned earlier', escalate: false },
    ],
  },
  {
    id: 'present',
    name: 'Presentation',
    systemPrompt: 'Present your solution mapped to their SPECIFIC problems. Reference exact pain points they mentioned. Show how each advantage solves their stated problem.',
    questions: [
      'Based on what you have told me about {{problem}}, here is how we specifically address that...',
    ],
    transitions: [
      { targetNodeId: 'commit', condition: 'Presentation complete or prospect asks about next steps' },
    ],
    maxTimeSeconds: 90,
    objectionHandlers: [
      { trigger: 'too expensive', response: 'Reframe in terms of cost of inaction they described. Ask what the problem costs them monthly.', escalate: false },
      { trigger: 'need to think about it', response: 'Validate. Ask what specific concern they want to think through.', escalate: false },
    ],
  },
  {
    id: 'commit',
    name: 'Commitment',
    systemPrompt: 'Low-pressure next step. Collaborative tone. Offer specific next steps, not a hard close.',
    questions: [
      'Based on what we have discussed, does this feel like something worth exploring further?',
      'Would it make sense to set up a quick 15-minute deep dive with our specialist?',
    ],
    transitions: [
      { targetNodeId: 'close_booked', condition: 'Prospect agrees to next step' },
      { targetNodeId: 'reschedule', condition: 'Prospect wants to schedule for later' },
      { targetNodeId: 'opt_out', condition: 'Prospect declines' },
    ],
    maxTimeSeconds: 60,
    objectionHandlers: [],
  },
  {
    id: 'close_booked',
    name: 'Close — Booked',
    systemPrompt: 'Confirm the appointment. Get specific date/time. Repeat back to confirm. Thank them genuinely.',
    questions: [],
    transitions: [],
    maxTimeSeconds: 60,
    objectionHandlers: [],
  },
  {
    id: 'reschedule',
    name: 'Reschedule',
    systemPrompt: 'Offer 2-3 specific callback times. Be accommodating. Confirm the time they choose.',
    questions: [
      'No problem at all. Would tomorrow morning or afternoon work better for a quick 5-minute call?',
    ],
    transitions: [],
    maxTimeSeconds: 45,
    objectionHandlers: [],
  },
  {
    id: 'opt_out',
    name: 'Opt-Out',
    systemPrompt: 'Respect their decision immediately. Thank them for their time. Confirm removal from list. End call gracefully.',
    questions: [],
    transitions: [],
    maxTimeSeconds: 15,
    objectionHandlers: [],
  },
]

// ─── Default Configs ───

export const DEFAULT_SCRIPT_CONFIG: ScriptConfig = {
  templateId: null,
  flowType: 'nepq',
  nodes: NEPQ_DEFAULT_NODES,
  globalDirectives: '',
  endCallPhrases: [
    'not interested', 'stop calling', 'do not call', 'remove me',
    'take me off your list', 'goodbye', 'no thank you',
  ],
  maxDurationSeconds: 600,
}

export const DEFAULT_VOICE_CONFIG: VoiceConfig = {
  provider: '11labs',
  voiceId: 'JBFqnCBsd6RMkjVDRZzb',  // George — natural male
  model: 'eleven_flash_v2_5',
  stability: 0.5,
  similarityBoost: 0.75,
  style: 0,
  useSpeakerBoost: false,
  speed: 1,
  optimizeStreamingLatency: 4,
}

export const DEFAULT_PERSONA_CONFIG: PersonaConfig = {
  name: 'Assistant',
  companyName: 'Our Company',
  role: 'representative',
  tone: 'warm',
  pacing: 'moderate',
  traits: ['patient', 'empathetic', 'professional'],
  customInstructions: '',
  firstMessage: 'Hi {{name}}, this is {{agentName}} from {{company}}. Do you have a quick moment?',
  voicemailMessage: 'Hi {{name}}, this is {{agentName}} from {{company}}. I was hoping to connect with you briefly. I\'ll try again later, or feel free to call us back. Thank you!',
}

export const DEFAULT_CALL_CONFIG: CallConfig = {
  phonePoolStrategy: 'round_robin',
  quietHoursStart: '09:00',
  quietHoursEnd: '21:00',
  quietHoursTimezone: 'America/Chicago',
  maxCallsPerDay: 100,
  maxCallsPerHourPerNumber: 15,
  recordingEnabled: false,
  voicemailDetection: true,
  silenceTimeoutSeconds: 30,
  retryOnFailure: false,
  transcriptionEnabled: true,
  analysisPlanEnabled: true,
}
