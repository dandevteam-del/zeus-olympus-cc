import type {
  ScriptConfig,
  VoiceConfig,
  PersonaConfig,
  CallConfig,
} from "./schemas";

interface ContactInfo {
  name?: string | null;
  company?: string | null;
  email?: string | null;
}

interface VapiVoiceOverride {
  provider: string;
  voiceId: string;
  model?: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
  speed?: number;
  optimizeStreamingLatency?: number;
}

interface VapiModelOverride {
  provider: string;
  model: string;
  messages: Array<{ role: string; content: string }>;
  temperature: number;
  maxTokens: number;
}

export interface VapiAssistantOverrides {
  voice: VapiVoiceOverride;
  model: VapiModelOverride;
  firstMessage: string;
  firstMessageMode: string;
  voicemailMessage?: string;
  endCallPhrases?: string[];
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  voicemailDetection?: { enabled: boolean };
  metadata?: Record<string, string>;
  server?: { url: string };
}

/** Interpolate {{variable}} placeholders in template strings. */
function interpolate(
  template: string,
  vars: Record<string, string | undefined | null>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

/** Build a system prompt from persona + script config. */
function buildSystemPrompt(
  persona: PersonaConfig,
  script: ScriptConfig,
  contact: ContactInfo | null,
): string {
  const parts: string[] = [];

  // Identity
  parts.push(
    `You are ${persona.name}, a ${persona.role} at ${persona.companyName}.`,
  );
  parts.push(
    `Your tone is ${persona.tone}. Your pacing is ${persona.pacing}.`,
  );
  if (persona.traits.length > 0) {
    parts.push(`Key traits: ${persona.traits.join(", ")}.`);
  }

  // Custom instructions
  if (persona.customInstructions) {
    parts.push("", persona.customInstructions);
  }

  // Global directives
  if (script.globalDirectives && script.globalDirectives.length > 0) {
    parts.push("", "## Directives");
    for (const d of script.globalDirectives) {
      parts.push(`- ${d}`);
    }
  }

  // Conversation flow
  parts.push("", "## Conversation Flow");
  for (const node of script.nodes) {
    parts.push(`### ${node.name}`);
    parts.push(node.systemPrompt);
    if (node.questions.length > 0) {
      parts.push("Suggested questions:");
      for (const q of node.questions) {
        parts.push(`- ${q}`);
      }
    }
    if (node.transitions.length > 0) {
      parts.push("Transitions:");
      for (const t of node.transitions) {
        parts.push(`- When "${t.condition}" → move to ${t.targetNode}`);
      }
    }
    if (node.objectionHandlers && node.objectionHandlers.length > 0) {
      parts.push("Objection handling:");
      for (const oh of node.objectionHandlers) {
        parts.push(`- If "${oh.trigger}": ${oh.response}`);
      }
    }
  }

  // End call phrases
  if (script.endCallPhrases && script.endCallPhrases.length > 0) {
    parts.push("", "## End Call Triggers");
    parts.push(
      `If the prospect says any of these, immediately end the call gracefully: ${script.endCallPhrases.join(", ")}`,
    );
  }

  // Contact context
  if (contact?.name) {
    parts.push("", `## Contact Info`);
    parts.push(`Name: ${contact.name}`);
    if (contact.company) parts.push(`Company: ${contact.company}`);
  }

  return parts.join("\n");
}

/**
 * Build VAPI assistantOverrides from a profile's config objects.
 */
export function buildVapiOverrides(
  profile: {
    id: string;
    userId: string;
    scriptConfig: unknown;
    voiceConfig: unknown;
    personaConfig: unknown;
    callConfig: unknown;
  },
  contact: ContactInfo | null,
  context: Record<string, string>,
  webhookUrl: string,
): VapiAssistantOverrides {
  const persona = profile.personaConfig as PersonaConfig;
  const script = profile.scriptConfig as ScriptConfig;
  const voice = profile.voiceConfig as VoiceConfig;
  const callCfg = profile.callConfig as CallConfig;

  const systemPrompt = buildSystemPrompt(persona, script, contact);

  const templateVars: Record<string, string | undefined | null> = {
    firstName: contact?.name?.split(" ")[0],
    name: contact?.name,
    agentName: persona.name,
    companyName: persona.companyName,
    ...context,
  };

  return {
    voice: {
      provider: voice.provider === "11labs" ? "11labs" : voice.provider,
      voiceId: voice.voiceId,
      ...(voice.model && { model: voice.model }),
      ...(voice.stability !== undefined && { stability: voice.stability }),
      ...(voice.similarityBoost !== undefined && {
        similarityBoost: voice.similarityBoost,
      }),
      ...(voice.style !== undefined && { style: voice.style }),
      ...(voice.useSpeakerBoost !== undefined && {
        useSpeakerBoost: voice.useSpeakerBoost,
      }),
      ...(voice.speed !== undefined && { speed: voice.speed }),
      ...(voice.optimizeStreamingLatency !== undefined && {
        optimizeStreamingLatency: voice.optimizeStreamingLatency,
      }),
    },
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [{ role: "system", content: systemPrompt }],
      temperature: 0.7,
      maxTokens: 250,
    },
    firstMessage: interpolate(persona.firstMessage, templateVars),
    firstMessageMode: "assistant-speaks-first",
    ...(persona.voicemailMessage && {
      voicemailMessage: interpolate(persona.voicemailMessage, templateVars),
    }),
    ...(script.endCallPhrases && { endCallPhrases: script.endCallPhrases }),
    silenceTimeoutSeconds: callCfg.silenceTimeoutSeconds,
    maxDurationSeconds: script.maxDurationSeconds,
    voicemailDetection: { enabled: callCfg.voicemailDetection },
    metadata: { profileId: profile.id, userId: profile.userId },
    server: { url: webhookUrl },
  };
}
