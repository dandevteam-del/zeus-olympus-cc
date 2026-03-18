import { z } from 'zod'

// ─── Flow Node Schemas ───

export const FlowTransitionSchema = z.object({
  targetNodeId: z.string().min(1),
  condition: z.string().min(1),
})

export const ObjectionHandlerSchema = z.object({
  trigger: z.string().min(1),
  response: z.string().min(1),
  escalate: z.boolean().default(false),
})

export const FlowNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  systemPrompt: z.string().min(1),
  questions: z.array(z.string()).default([]),
  transitions: z.array(FlowTransitionSchema).default([]),
  maxTimeSeconds: z.number().int().min(5).max(300).default(60),
  objectionHandlers: z.array(ObjectionHandlerSchema).default([]),
})

// ─── Config Schemas ───

export const ScriptConfigSchema = z.object({
  templateId: z.string().nullable().default(null),
  flowType: z.enum(['nepq', 'qualification', 'appointment', 'custom']).default('nepq'),
  nodes: z.array(FlowNodeSchema).min(1),
  globalDirectives: z.string().default(''),
  endCallPhrases: z.array(z.string()).default([
    'not interested', 'stop calling', 'do not call', 'remove me', 'take me off your list',
    'goodbye', 'no thank you',
  ]),
  maxDurationSeconds: z.number().int().min(30).max(1800).default(600),
})

export const VoiceConfigSchema = z.object({
  provider: z.enum(['11labs', 'vapi', 'openai']).default('11labs'),
  voiceId: z.string().min(1),
  model: z.enum([
    'eleven_flash_v2_5', 'eleven_turbo_v2_5', 'eleven_multilingual_v2',
  ]).default('eleven_flash_v2_5'),
  stability: z.number().min(0).max(1).default(0.5),
  similarityBoost: z.number().min(0).max(1).default(0.75),
  style: z.number().min(0).max(1).default(0),
  useSpeakerBoost: z.boolean().default(false),
  speed: z.number().min(0.5).max(2).default(1),
  optimizeStreamingLatency: z.number().int().min(0).max(4).default(4),
})

export const PersonaConfigSchema = z.object({
  name: z.string().min(1).default('Assistant'),
  companyName: z.string().min(1).default('Our Company'),
  role: z.string().min(1).default('representative'),
  tone: z.enum(['professional', 'casual', 'warm', 'authoritative', 'empathetic']).default('warm'),
  pacing: z.enum(['fast', 'moderate', 'slow']).default('moderate'),
  traits: z.array(z.string()).default(['patient', 'empathetic', 'professional']),
  customInstructions: z.string().default(''),
  firstMessage: z.string().default('Hi {{name}}, this is {{agentName}} from {{company}}. Do you have a quick moment?'),
  voicemailMessage: z.string().default('Hi {{name}}, this is {{agentName}} from {{company}}. I was hoping to connect with you briefly. I\'ll try again later, or feel free to call us back. Thank you!'),
})

export const CallConfigSchema = z.object({
  phonePoolStrategy: z.enum(['round_robin', 'least_recent', 'geo_match', 'reputation']).default('round_robin'),
  quietHoursStart: z.string().default('09:00'),
  quietHoursEnd: z.string().default('21:00'),
  quietHoursTimezone: z.string().default('America/Chicago'),
  maxCallsPerDay: z.number().int().min(1).max(1000).default(100),
  maxCallsPerHourPerNumber: z.number().int().min(1).max(60).default(15),
  recordingEnabled: z.boolean().default(false),
  voicemailDetection: z.boolean().default(true),
  silenceTimeoutSeconds: z.number().int().min(5).max(120).default(30),
  retryOnFailure: z.boolean().default(false),
  transcriptionEnabled: z.boolean().default(true),
  analysisPlanEnabled: z.boolean().default(true),
})

// ─── API Request Schemas ───

export const CreateProfileSchema = z.object({
  name: z.string().min(1).max(100),
  scriptConfig: ScriptConfigSchema,
  voiceConfig: VoiceConfigSchema,
  personaConfig: PersonaConfigSchema,
  callConfig: CallConfigSchema,
  vapiAssistantId: z.string().optional(),
})

export const UpdateProfileSchema = CreateProfileSchema.partial()

export const InitiateCallSchema = z.object({
  toNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, 'Must be E.164 format'),
  profileId: z.string().min(1),
  contactId: z.string().optional(),
  context: z.record(z.string()).optional(),
})

export const CreateContactSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{1,14}$/, 'Must be E.164 format'),
  name: z.string().optional(),
  email: z.string().email().optional(),
  company: z.string().optional(),
  consentType: z.enum(['PEWC', 'EXPRESS', 'NONE']).default('NONE'),
  consentMethod: z.string().optional(),
  consentScope: z.string().optional(),
  ghlContactId: z.string().optional(),
  crmSource: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
})

export const AddPhoneSchema = z.object({
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, 'Must be E.164 format'),
  twilioSid: z.string().optional(),
  vapiPhoneId: z.string().optional(),
  friendlyName: z.string().optional(),
  region: z.string().optional(),
})

export const CreateScriptTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  flowType: z.enum(['nepq', 'qualification', 'appointment', 'custom']),
  nodes: z.array(FlowNodeSchema).min(1),
  metadata: z.record(z.unknown()).optional(),
})

export const CreatePersonaTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  config: PersonaConfigSchema,
})

// ─── Type exports ───
export type ScriptConfig = z.infer<typeof ScriptConfigSchema>
export type VoiceConfig = z.infer<typeof VoiceConfigSchema>
export type PersonaConfig = z.infer<typeof PersonaConfigSchema>
export type CallConfig = z.infer<typeof CallConfigSchema>
export type FlowNode = z.infer<typeof FlowNodeSchema>
export type FlowTransition = z.infer<typeof FlowTransitionSchema>
export type ObjectionHandler = z.infer<typeof ObjectionHandlerSchema>
