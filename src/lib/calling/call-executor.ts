import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { createCall as createVapiCall } from "./vapi-client";
import { selectPhone, markPhoneUsed } from "./phone-selector";
import { runComplianceChecks } from "./compliance";
import { buildVapiOverrides } from "./profile-builder";
import type { CallConfig } from "./schemas";

export interface RapidDialResult {
  success: boolean;
  callId?: string;
  vapiCallId?: string;
  fromNumber?: string;
  error?: string;
  complianceWarnings?: string[];
}

/**
 * Execute a rapid dial call:
 * 1. Load profile
 * 2. Run compliance checks
 * 3. Select phone from pool
 * 4. Build VAPI overrides
 * 5. Call VAPI API
 * 6. Store call record
 */
export async function executeRapidDial(
  userId: string,
  profileId: string,
  toNumber: string,
  contactId?: string,
  context?: Record<string, string>,
): Promise<RapidDialResult> {
  // 1. Load profile
  const profile = await prisma.rapidDialingProfile.findFirst({
    where: { id: profileId, userId },
  });
  if (!profile) {
    return { success: false, error: "Profile not found" };
  }
  if (profile.status !== "ACTIVE") {
    return { success: false, error: "Profile is not active" };
  }

  const callConfig = profile.callConfig as CallConfig;

  // 2. Select phone from pool
  const phone = await selectPhone(
    userId,
    callConfig.phonePoolStrategy as any,
    toNumber,
  );

  // 3. Compliance checks
  const compliance = await runComplianceChecks(
    userId,
    toNumber,
    phone?.phoneNumber ?? null,
    callConfig,
  );
  if (!compliance.allowed) {
    return {
      success: false,
      error: compliance.reason,
      complianceWarnings: compliance.warnings,
    };
  }

  // 4. Load contact info if provided
  let contact: { name: string | null; company: string | null; email: string | null } | null = null;
  if (contactId) {
    contact = await prisma.contact.findFirst({
      where: { id: contactId, userId },
      select: { name: true, company: true, email: true },
    });
  }

  // 5. Build VAPI overrides
  const webhookUrl = `${env.CALLING_WEBHOOK_URL}/api/calling/webhooks/vapi`;
  const overrides = buildVapiOverrides(
    profile,
    contact,
    context ?? {},
    webhookUrl,
  );

  // 6. Create call record first (status: INITIATED)
  const callRecord = await prisma.call.create({
    data: {
      userId,
      profileId,
      phonePoolId: phone?.id,
      toNumber,
      fromNumber: phone?.phoneNumber,
      status: "INITIATED",
      consentVerified: compliance.warnings.length === 0,
    },
  });

  try {
    // 7. Call VAPI
    const vapiResponse = await createVapiCall({
      phoneNumberId: phone?.phoneNumber
        ? undefined
        : env.VAPI_PHONE_NUMBER_ID || undefined,
      assistantOverrides: overrides,
      customer: { number: toNumber },
      ...(profile.vapiAssistantId
        ? { assistantId: profile.vapiAssistantId }
        : {
            assistant: {
              voice: overrides.voice,
              model: overrides.model,
              firstMessage: overrides.firstMessage,
              firstMessageMode: overrides.firstMessageMode,
              endCallPhrases: overrides.endCallPhrases,
              silenceTimeoutSeconds: overrides.silenceTimeoutSeconds,
              maxDurationSeconds: overrides.maxDurationSeconds,
              voicemailDetection: overrides.voicemailDetection,
              server: overrides.server,
            },
          }),
    });

    // 8. Update call record with VAPI call ID
    await prisma.call.update({
      where: { id: callRecord.id },
      data: {
        vapiCallId: vapiResponse.id,
        status: "RINGING",
      },
    });

    // 9. Mark phone as used (fire and forget)
    if (phone) {
      markPhoneUsed(phone.id).catch(() => {});
    }

    return {
      success: true,
      callId: callRecord.id,
      vapiCallId: vapiResponse.id,
      fromNumber: phone?.phoneNumber,
      complianceWarnings: compliance.warnings,
    };
  } catch (error) {
    // Update call record as failed
    await prisma.call.update({
      where: { id: callRecord.id },
      data: { status: "FAILED" },
    });

    return {
      success: false,
      callId: callRecord.id,
      error: error instanceof Error ? error.message : "VAPI call failed",
      complianceWarnings: compliance.warnings,
    };
  }
}
