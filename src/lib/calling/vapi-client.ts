import { env } from "@/lib/env";

const VAPI_BASE_URL = "https://api.vapi.ai";

interface VapiRequestOptions extends RequestInit {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: any;
}

/**
 * Base request wrapper for VAPI API calls
 */
async function vapiRequest<T>(
  path: string,
  options: VapiRequestOptions = {}
): Promise<T> {
  const { method = "GET", body, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.VAPI_API_KEY}`,
    "Content-Type": "application/json",
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };

  const url = `${VAPI_BASE_URL}${path}`;

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    ...fetchOptions,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `VAPI API error (${response.status}): ${errorText || response.statusText}`
    );
  }

  return response.json() as Promise<T>;
}

// ============================================================================
// Types
// ============================================================================

export interface VapiCreateCallRequest {
  phoneNumberId?: string;
  assistantId?: string;
  assistant?: VapiAssistant;
  customer?: {
    number: string;
    name?: string;
  };
  assistantOverrides?: Partial<VapiAssistant>;
}

export interface VapiAssistant {
  name?: string;
  model?: {
    provider: string;
    model: string;
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    messages?: Array<{ role: string; content: string }>;
  };
  voice?: {
    provider: string;
    voiceId: string;
    [key: string]: any;
  };
  firstMessage?: string;
  firstMessageMode?: string;
  endCallPhrases?: string[];
  recordingEnabled?: boolean;
  endCallFunctionEnabled?: boolean;
  silenceTimeoutSeconds?: number;
  responseDelaySeconds?: number;
  maxDurationSeconds?: number;
  backgroundSound?: string;
  backchannelingEnabled?: boolean;
  voicemailDetection?: {
    enabled: boolean;
    provider?: string;
  };
  transcriber?: {
    provider: string;
    model?: string;
    language?: string;
  };
  server?: {
    url: string;
  };
  metadata?: Record<string, string>;
}

export interface VapiCall {
  id: string;
  status: "queued" | "ringing" | "in-progress" | "forwarding" | "ended";
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  endedAt?: string;
  phoneNumberId?: string;
  assistantId?: string;
  customer?: {
    number: string;
    name?: string;
  };
  cost?: number;
  costBreakdown?: {
    transport?: number;
    stt?: number;
    llm?: number;
    tts?: number;
    vapi?: number;
    total?: number;
  };
  messages?: Array<{
    role: string;
    content: string;
    time: number;
  }>;
  recordingUrl?: string;
  transcript?: string;
  analysis?: {
    summary?: string;
    successEvaluation?: string;
  };
  endedReason?:
    | "assistant-ended-call"
    | "customer-ended-call"
    | "silence-timeout"
    | "max-duration-reached"
    | "pipeline-error"
    | "assistant-not-found"
    | "phone-number-not-found";
}

export interface VapiPhoneNumber {
  id: string;
  provider: "twilio" | "vapi" | "vonage" | "telnyx";
  number: string;
  createdAt: string;
  updatedAt: string;
  name?: string;
  assistantId?: string;
}

// ============================================================================
// API Methods
// ============================================================================

/**
 * Create an outbound call
 */
export async function createCall(
  request: VapiCreateCallRequest
): Promise<VapiCall> {
  return vapiRequest<VapiCall>("/call", {
    method: "POST",
    body: request,
  });
}

/**
 * Get call details by ID
 */
export async function getCall(callId: string): Promise<VapiCall> {
  return vapiRequest<VapiCall>(`/call/${callId}`);
}

/**
 * List calls with optional limit
 */
export async function listCalls(limit: number = 20): Promise<VapiCall[]> {
  return vapiRequest<VapiCall[]>(`/call?limit=${limit}`);
}

/**
 * List all assistants
 */
export async function listAssistants(): Promise<VapiAssistant[]> {
  return vapiRequest<VapiAssistant[]>("/assistant");
}

/**
 * List all phone numbers
 */
export async function listPhoneNumbers(): Promise<VapiPhoneNumber[]> {
  return vapiRequest<VapiPhoneNumber[]>("/phone-number");
}

/**
 * Create a new assistant
 */
export async function createAssistant(
  assistant: VapiAssistant
): Promise<VapiAssistant & { id: string }> {
  return vapiRequest<VapiAssistant & { id: string }>("/assistant", {
    method: "POST",
    body: assistant,
  });
}

/**
 * Update an existing assistant
 */
export async function updateAssistant(
  assistantId: string,
  updates: Partial<VapiAssistant>
): Promise<VapiAssistant & { id: string }> {
  return vapiRequest<VapiAssistant & { id: string }>(
    `/assistant/${assistantId}`,
    {
      method: "PATCH",
      body: updates,
    }
  );
}

/**
 * Delete an assistant
 */
export async function deleteAssistant(assistantId: string): Promise<void> {
  await vapiRequest<void>(`/assistant/${assistantId}`, {
    method: "DELETE",
  });
}

/**
 * Get assistant by ID
 */
export async function getAssistant(
  assistantId: string
): Promise<VapiAssistant & { id: string }> {
  return vapiRequest<VapiAssistant & { id: string }>(
    `/assistant/${assistantId}`
  );
}
