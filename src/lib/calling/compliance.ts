import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";
import type { CallConfig } from "./schemas";

export interface ComplianceResult {
  allowed: boolean;
  reason?: string;
  warnings: string[];
}

function hashPhone(phone: string): string {
  return createHash("sha256").update(phone).digest("hex");
}

/** Check if a phone number is on the internal DNC list. */
async function checkDNC(userId: string, phone: string): Promise<boolean> {
  const hash = hashPhone(phone);
  const contact = await prisma.contact.findFirst({
    where: {
      userId,
      OR: [{ phone }, { phoneHash: hash }],
      dncListed: true,
    },
    select: { id: true },
  });
  return !!contact;
}

/** Check consent status for a contact. */
async function checkConsent(
  userId: string,
  phone: string,
): Promise<{ hasConsent: boolean; type: string | null }> {
  const contact = await prisma.contact.findFirst({
    where: { userId, phone },
    select: { consentType: true, consentDate: true, optOutDate: true },
  });
  if (!contact) return { hasConsent: false, type: null };
  if (contact.optOutDate) return { hasConsent: false, type: null };
  if (contact.consentType === "NONE") return { hasConsent: false, type: "NONE" };
  return { hasConsent: true, type: contact.consentType };
}

/** Check if we're within allowed calling hours. */
function checkQuietHours(callConfig: CallConfig): {
  allowed: boolean;
  reason?: string;
} {
  const qh = callConfig.quietHours;
  if (!qh || !qh.enabled) return { allowed: true };

  const now = new Date();
  // Get current hour in the configured timezone
  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone: qh.timezone,
  });
  const currentHour = parseInt(formatter.format(now), 10);

  const { startHour, endHour } = qh;

  // Quiet hours: calls NOT allowed between startHour and endHour
  // e.g. startHour=20, endHour=9 means no calls 8PM-9AM
  let inQuietHours = false;
  if (startHour > endHour) {
    // Wraps midnight: 20-9 means quiet from 20:00 to 09:00
    inQuietHours = currentHour >= startHour || currentHour < endHour;
  } else {
    inQuietHours = currentHour >= startHour && currentHour < endHour;
  }

  if (inQuietHours) {
    return {
      allowed: false,
      reason: `Outside calling hours. Quiet hours: ${startHour}:00 - ${endHour}:00 ${qh.timezone}`,
    };
  }
  return { allowed: true };
}

/** Check daily call rate limit. */
async function checkDailyRateLimit(
  userId: string,
  maxCallsPerDay?: number,
): Promise<{ allowed: boolean; count: number }> {
  if (!maxCallsPerDay) return { allowed: true, count: 0 };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const count = await prisma.call.count({
    where: {
      userId,
      initiatedAt: { gte: today },
    },
  });

  return { allowed: count < maxCallsPerDay, count };
}

/** Check per-number hourly rate limit. */
async function checkNumberRateLimit(
  userId: string,
  fromNumber: string,
  maxPerHour?: number,
): Promise<{ allowed: boolean; count: number }> {
  if (!maxPerHour) return { allowed: true, count: 0 };

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const count = await prisma.call.count({
    where: {
      userId,
      fromNumber,
      initiatedAt: { gte: oneHourAgo },
    },
  });

  return { allowed: count < maxPerHour, count };
}

/**
 * Run all compliance checks before initiating a call.
 * Returns whether the call is allowed plus any warnings.
 */
export async function runComplianceChecks(
  userId: string,
  toNumber: string,
  fromNumber: string | null,
  callConfig: CallConfig,
): Promise<ComplianceResult> {
  const warnings: string[] = [];

  // 1. DNC check
  const isDNC = await checkDNC(userId, toNumber);
  if (isDNC) {
    return { allowed: false, reason: "Number is on DNC list", warnings };
  }

  // 2. Consent check
  const consent = await checkConsent(userId, toNumber);
  if (!consent.hasConsent) {
    warnings.push("No explicit consent on file for this number");
  }

  // 3. Quiet hours
  const quietCheck = checkQuietHours(callConfig);
  if (!quietCheck.allowed) {
    return { allowed: false, reason: quietCheck.reason, warnings };
  }

  // 4. Daily rate limit
  const dailyCheck = await checkDailyRateLimit(
    userId,
    callConfig.maxCallsPerDay,
  );
  if (!dailyCheck.allowed) {
    return {
      allowed: false,
      reason: `Daily call limit reached (${dailyCheck.count}/${callConfig.maxCallsPerDay})`,
      warnings,
    };
  }

  // 5. Per-number hourly rate limit
  if (fromNumber) {
    const numberCheck = await checkNumberRateLimit(
      userId,
      fromNumber,
      callConfig.maxCallsPerHourPerNumber,
    );
    if (!numberCheck.allowed) {
      return {
        allowed: false,
        reason: `Hourly limit reached for ${fromNumber} (${numberCheck.count}/${callConfig.maxCallsPerHourPerNumber})`,
        warnings,
      };
    }
  }

  return { allowed: true, warnings };
}

/** Hash a phone number for DNC matching. */
export { hashPhone };
