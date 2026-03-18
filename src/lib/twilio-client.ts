// @ts-nocheck
import twilio from "twilio";
import { env } from "@/lib/env";

// ============================================================================
// Singleton Client
// ============================================================================

let twilioClient: ReturnType<typeof twilio> | null = null;

/**
 * Get or create the Twilio client singleton
 */
export function getClient() {
  if (!twilioClient) {
    if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN) {
      throw new Error(
        "Missing Twilio credentials: TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are required"
      );
    }
    twilioClient = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
  }
  return twilioClient;
}

// ============================================================================
// Phone Number Management
// ============================================================================

export interface TwilioPhoneNumber {
  sid: string;
  phoneNumber: string;
  friendlyName: string;
  capabilities: {
    voice: boolean;
    sms: boolean;
    mms: boolean;
  };
}

/**
 * List all phone numbers owned by this Twilio account
 */
export async function listOwnedNumbers(): Promise<TwilioPhoneNumber[]> {
  const client = getClient();
  const numbers = await client.incomingPhoneNumbers.list();

  return numbers.map((num) => ({
    sid: num.sid,
    phoneNumber: num.phoneNumber,
    friendlyName: num.friendlyName || num.phoneNumber,
    capabilities: {
      voice: num.capabilities.voice ?? false,
      sms: num.capabilities.sms ?? false,
      mms: num.capabilities.mms ?? false,
    },
  }));
}

export interface AvailablePhoneNumber {
  phoneNumber: string;
  friendlyName: string;
  locality: string;
  region: string;
  postalCode?: string;
  capabilities: {
    voice: boolean;
    sms: boolean;
    mms: boolean;
  };
}

/**
 * Search for available phone numbers in the US
 * @param areaCode - Optional area code to filter by (e.g., "415")
 * @param limit - Maximum number of results (default: 10)
 */
export async function searchAvailableNumbers(
  areaCode?: string,
  limit: number = 10
): Promise<AvailablePhoneNumber[]> {
  const client = getClient();

  const searchOptions: {
    limit: number;
    areaCode?: number;
  } = { limit };

  if (areaCode) {
    searchOptions.areaCode = parseInt(areaCode, 10);
  }

  const available = await client
    .availablePhoneNumbers("US")
    .local.list(searchOptions);

  return available.map((num) => ({
    phoneNumber: num.phoneNumber,
    friendlyName: num.friendlyName || num.phoneNumber,
    locality: num.locality || "",
    region: num.region || "",
    postalCode: num.postalCode,
    capabilities: {
      voice: num.capabilities.voice ?? false,
      sms: num.capabilities.sms ?? false,
      mms: num.capabilities.mms ?? false,
    },
  }));
}

export interface PurchaseNumberResult {
  sid: string;
  phoneNumber: string;
  friendlyName: string;
}

/**
 * Purchase a phone number
 * @param phoneNumber - E.164 formatted phone number (e.g., "+14155551234")
 */
export async function purchaseNumber(
  phoneNumber: string
): Promise<PurchaseNumberResult> {
  const client = getClient();

  const purchased = await client.incomingPhoneNumbers.create({
    phoneNumber,
  });

  return {
    sid: purchased.sid,
    phoneNumber: purchased.phoneNumber,
    friendlyName: purchased.friendlyName || purchased.phoneNumber,
  };
}

/**
 * Release (delete) a phone number
 * @param sid - The Twilio SID of the phone number to release
 */
export async function releaseNumber(sid: string): Promise<void> {
  const client = getClient();
  await client.incomingPhoneNumbers(sid).remove();
}

// ============================================================================
// Call Management
// ============================================================================

export interface MakeCallOptions {
  to: string;
  from: string;
  twimlUrl: string;
  statusCallback?: string;
  statusCallbackEvent?: string[];
  record?: boolean;
  recordingStatusCallback?: string;
  timeout?: number;
  machineDetection?: "Enable" | "DetectMessageEnd";
  asyncAmd?: boolean;
  asyncAmdStatusCallback?: string;
}

export interface CallResult {
  sid: string;
  to: string;
  from: string;
  status: string;
}

/**
 * Make a direct outbound call using Twilio
 * This is a fallback method - normally calls should go through VAPI
 *
 * @param to - E.164 formatted destination number
 * @param from - E.164 formatted caller ID (must be a Twilio number you own)
 * @param twimlUrl - URL that returns TwiML instructions for the call
 * @param options - Additional call options
 */
export async function makeDirectCall(
  to: string,
  from: string,
  twimlUrl: string,
  options: Partial<MakeCallOptions> = {}
): Promise<CallResult> {
  const client = getClient();

  const call = await client.calls.create({
    to,
    from,
    url: twimlUrl,
    statusCallback: options.statusCallback,
    statusCallbackEvent: options.statusCallbackEvent,
    record: options.record,
    recordingStatusCallback: options.recordingStatusCallback,
    timeout: options.timeout,
    machineDetection: options.machineDetection,
    asyncAmd: options.asyncAmd ? 'true' : undefined,
    asyncAmdStatusCallback: options.asyncAmdStatusCallback,
  });

  return {
    sid: call.sid,
    to: call.to,
    from: call.from,
    status: call.status,
  };
}

/**
 * Get call details by SID
 */
export async function getCall(callSid: string) {
  const client = getClient();
  return await client.calls(callSid).fetch();
}

/**
 * Update a call in progress (e.g., to hang up)
 */
export async function updateCall(
  callSid: string,
  updates: { status?: "canceled" | "completed"; url?: string }
) {
  const client = getClient();
  return await client.calls(callSid).update(updates);
}

/**
 * Hang up an active call
 */
export async function hangUpCall(callSid: string) {
  return await updateCall(callSid, { status: "completed" });
}

/**
 * List recent calls with optional filters
 */
export async function listCalls(options?: {
  to?: string;
  from?: string;
  status?:
    | "queued"
    | "ringing"
    | "in-progress"
    | "completed"
    | "failed"
    | "busy"
    | "no-answer"
    | "canceled";
  limit?: number;
}) {
  const client = getClient();
  return await client.calls.list(options);
}
