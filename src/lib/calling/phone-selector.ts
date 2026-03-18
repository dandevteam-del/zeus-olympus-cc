import { prisma } from "@/lib/prisma";

type PhonePoolEntry = {
  id: string;
  phoneNumber: string;
  areaCode: string | null;
  region: string | null;
  callCount: number;
  answerRate: number;
  spamFlagged: boolean;
  lastUsedAt: Date | null;
};

export type PhonePoolStrategy =
  | "round_robin"
  | "least_recent"
  | "geo_match"
  | "reputation";

/**
 * Select the best phone number from the user's pool based on strategy.
 */
export async function selectPhone(
  userId: string,
  strategy: PhonePoolStrategy,
  targetNumber?: string,
): Promise<PhonePoolEntry | null> {
  const pool = await prisma.phonePool.findMany({
    where: { userId, inRotation: true, spamFlagged: false },
    select: {
      id: true,
      phoneNumber: true,
      areaCode: true,
      region: true,
      callCount: true,
      answerRate: true,
      spamFlagged: true,
      lastUsedAt: true,
    },
  });

  if (pool.length === 0) return null;

  switch (strategy) {
    case "round_robin":
      return selectRoundRobin(pool);
    case "least_recent":
      return selectLeastRecent(pool);
    case "geo_match":
      return selectGeoMatch(pool, targetNumber);
    case "reputation":
      return selectReputation(pool);
    default:
      return selectRoundRobin(pool);
  }
}

/** Round robin: pick the one used longest ago. Same as least_recent but simpler. */
function selectRoundRobin(pool: PhonePoolEntry[]): PhonePoolEntry {
  return pool.sort((a, b) => {
    const aTime = a.lastUsedAt?.getTime() ?? 0;
    const bTime = b.lastUsedAt?.getTime() ?? 0;
    return aTime - bTime;
  })[0];
}

/** Least recently used number. */
function selectLeastRecent(pool: PhonePoolEntry[]): PhonePoolEntry {
  return pool.sort((a, b) => {
    const aTime = a.lastUsedAt?.getTime() ?? 0;
    const bTime = b.lastUsedAt?.getTime() ?? 0;
    return aTime - bTime;
  })[0];
}

/** Match area code to target number for local presence. */
function selectGeoMatch(
  pool: PhonePoolEntry[],
  targetNumber?: string,
): PhonePoolEntry {
  if (!targetNumber || targetNumber.length < 5) {
    return selectRoundRobin(pool);
  }

  // Extract area code from E.164 US number: +1XXXNNNNNNN -> XXX
  const targetArea = targetNumber.startsWith("+1")
    ? targetNumber.slice(2, 5)
    : null;

  if (targetArea) {
    // Exact area code match
    const exactMatch = pool.find((p) => p.areaCode === targetArea);
    if (exactMatch) return exactMatch;

    // Same region match
    const regionMatches = pool.filter(
      (p) => p.region && p.areaCode?.charAt(0) === targetArea.charAt(0),
    );
    if (regionMatches.length > 0) {
      return selectReputation(regionMatches);
    }
  }

  // Fallback to reputation-based
  return selectReputation(pool);
}

/** Pick the number with the best answer rate. */
function selectReputation(pool: PhonePoolEntry[]): PhonePoolEntry {
  return pool.sort((a, b) => b.answerRate - a.answerRate)[0];
}

/** Mark a phone as used (call after dialing). */
export async function markPhoneUsed(phonePoolId: string): Promise<void> {
  await prisma.phonePool.update({
    where: { id: phonePoolId },
    data: {
      lastUsedAt: new Date(),
      callCount: { increment: 1 },
    },
  });
}
