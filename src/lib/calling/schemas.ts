import { z } from "zod";

// ============================================================================
// Flow & Script Schemas
// ============================================================================

export const FlowTransitionSchema = z.object({
  condition: z.string(),
  targetNode: z.string(),
  priority: z.number().int().min(0).default(0),
});

export const ObjectionHandlerSchema = z.object({
  trigger: z.string(),
  response: z.string(),
  followUpQuestion: z.string().optional(),
});

export const FlowNodeSchema = z.object({
  id: z.string(),
  name: z.string(),
  systemPrompt: z.string(),
  questions: z.array(z.string()),
  transitions: z.array(FlowTransitionSchema),
  maxTimeSeconds: z.number().int().min(0).optional(),
  objectionHandlers: z.array(ObjectionHandlerSchema).optional(),
});

export const ScriptConfigSchema = z.object({
  flowType: z.enum(["nepq", "qualification", "appointment", "custom"]),
  nodes: z.array(FlowNodeSchema),
  globalDirectives: z.array(z.string()).optional(),
  endCallPhrases: z.array(z.string()).optional(),
  maxDurationSeconds: z.number().int().min(60).max(3600).optional(),
});

// ============================================================================
// Voice Config Schema
// ============================================================================

export const VoiceConfigSchema = z.object({
  provider: z.enum(["11labs", "vapi", "openai"]),
  voiceId: z.string(),
  model: z
    .enum([
      "eleven_flash_v2_5",
      "eleven_turbo_v2_5",
      "eleven_multilingual_v2",
    ])
    .optional(),
  stability: z.number().min(0).max(1).optional(),
  similarityBoost: z.number().min(0).max(1).optional(),
  style: z.number().min(0).max(1).optional(),
  useSpeakerBoost: z.boolean().optional(),
  speed: z.number().min(0.5).max(2).optional(),
  optimizeStreamingLatency: z.number().int().min(0).max(4).optional(),
});

// ============================================================================
// Persona Config Schema
// ============================================================================

export const PersonaConfigSchema = z.object({
  name: z.string(),
  companyName: z.string(),
  role: z.string(),
  tone: z.enum([
    "professional",
    "casual",
    "warm",
    "authoritative",
    "empathetic",
  ]),
  pacing: z.enum(["fast", "moderate", "slow"]),
  traits: z.array(z.string()),
  customInstructions: z.string().optional(),
  firstMessage: z.string(),
  voicemailMessage: z.string().optional(),
});

// ============================================================================
// Call Config Schema
// ============================================================================

export const CallConfigSchema = z.object({
  phonePoolStrategy: z.enum([
    "round_robin",
    "least_recent",
    "geo_match",
    "reputation",
  ]),
  quietHours: z
    .object({
      enabled: z.boolean(),
      startHour: z.number().int().min(0).max(23),
      endHour: z.number().int().min(0).max(23),
      timezone: z.string(),
    })
    .optional(),
  maxCallsPerDay: z.number().int().min(1).optional(),
  maxCallsPerHourPerNumber: z.number().int().min(1).optional(),
  recordingEnabled: z.boolean().default(true),
  voicemailDetection: z.boolean().default(true),
  silenceTimeoutSeconds: z.number().int().min(5).max(60).default(10),
  retryOnFailure: z.boolean().default(true),
  transcriptionEnabled: z.boolean().default(true),
  analysisPlanEnabled: z.boolean().default(true),
});

// ============================================================================
// Power Dialer Config Schema
// ============================================================================

export const PowerDialerConfigSchema = z.object({
  lineCount: z.number().int().min(1).max(5),
  maxLines: z.number().int().min(1).max(10),
  amdEnabled: z.boolean().default(true),
  amdTimeout: z.number().int().min(3).max(30).default(5),
  amdSpeechThreshold: z.number().min(0).max(1).optional(),
  bridgeTimeoutMs: z.number().int().min(1000).max(60000).optional(),
  abandonRateThreshold: z.number().min(0).max(0.05).default(0.03),
  leadRetryDelay: z.number().int().min(0).optional(),
  maxAttemptsPerLead: z.number().int().min(1).max(10).default(3),
  paceMode: z.enum(["predictive", "progressive", "preview"]),
  holdMusicUrl: z.string().url().nullable().optional(),
});

// ============================================================================
// API Request Schemas
// ============================================================================

export const CreateProfileSchema = z.object({
  name: z.string().min(1).max(255),
  mode: z.enum(["RAPID_DIAL", "POWER_DIALER"]),
  scriptConfig: ScriptConfigSchema,
  voiceConfig: VoiceConfigSchema,
  personaConfig: PersonaConfigSchema,
  callConfig: CallConfigSchema,
  powerDialerConfig: PowerDialerConfigSchema.optional(),
});

export const UpdateProfileSchema = CreateProfileSchema.partial();

export const InitiateCallSchema = z.object({
  toNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, "Must be E.164 format"),
  profileId: z.string().min(1),
  contactId: z.string().min(1).optional(),
  context: z.record(z.string(), z.any()).optional(),
});

export const CreateContactSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{1,14}$/, "Must be E.164 format"),
  name: z.string().min(1).max(255),
  email: z.string().email().optional(),
  company: z.string().max(255).optional(),
  consentType: z.enum(["PEWC", "EXPRESS", "NONE"]).default("NONE"),
  consentDate: z.string().datetime().optional(),
  timezone: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const AddPhoneSchema = z.object({
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/, "Must be E.164 format"),
  twilioSid: z.string().optional(),
  vapiPhoneId: z.string().optional(),
  friendlyName: z.string().max(255).optional(),
  region: z.string().max(50).optional(),
});

export const CreateScriptTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string().max(100).optional(),
  scriptConfig: ScriptConfigSchema,
  isPublic: z.boolean().default(false),
});

export const CreatePersonaTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string().max(100).optional(),
  personaConfig: PersonaConfigSchema,
  voiceConfig: VoiceConfigSchema,
  isPublic: z.boolean().default(false),
});

export const CreateCampaignSchema = z.object({
  name: z.string().min(1).max(255),
  profileId: z.string(),
  lineCount: z.number().int().min(1).max(5),
  maxLines: z.number().int().min(1).max(10),
});

export const AddCampaignLeadSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{1,14}$/, "Must be E.164 format"),
  name: z.string().min(1).max(255),
  email: z.string().email().optional(),
  company: z.string().max(255).optional(),
  priority: z.number().int().min(0).max(10).default(5),
  maxAttempts: z.number().int().min(1).max(10).default(3),
  metadata: z.record(z.string(), z.any()).optional(),
});

// ============================================================================
// Type Exports
// ============================================================================

export type FlowTransition = z.infer<typeof FlowTransitionSchema>;
export type ObjectionHandler = z.infer<typeof ObjectionHandlerSchema>;
export type FlowNode = z.infer<typeof FlowNodeSchema>;
export type ScriptConfig = z.infer<typeof ScriptConfigSchema>;
export type VoiceConfig = z.infer<typeof VoiceConfigSchema>;
export type PersonaConfig = z.infer<typeof PersonaConfigSchema>;
export type CallConfig = z.infer<typeof CallConfigSchema>;
export type PowerDialerConfig = z.infer<typeof PowerDialerConfigSchema>;
export type CreateProfile = z.infer<typeof CreateProfileSchema>;
export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;
export type InitiateCall = z.infer<typeof InitiateCallSchema>;
export type CreateContact = z.infer<typeof CreateContactSchema>;
export type AddPhone = z.infer<typeof AddPhoneSchema>;
export type CreateScriptTemplate = z.infer<typeof CreateScriptTemplateSchema>;
export type CreatePersonaTemplate = z.infer<
  typeof CreatePersonaTemplateSchema
>;
export type CreateCampaign = z.infer<typeof CreateCampaignSchema>;
export type AddCampaignLead = z.infer<typeof AddCampaignLeadSchema>;
