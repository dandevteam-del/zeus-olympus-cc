import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export interface CampaignStartResult {
  success: boolean;
  sessionId?: string;
  error?: string;
}

export interface CampaignStopResult {
  success: boolean;
  error?: string;
}

/**
 * Start a power dialer campaign by proxying to kg_dialer backend.
 * kg_dialer handles the multi-line orchestration, Twilio conference,
 * AMD detection, and VAPI agent bridging.
 */
export async function startCampaign(
  userId: string,
  campaignId: string,
): Promise<CampaignStartResult> {
  // Load campaign with profile
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
    include: {
      profile: true,
      leads: {
        where: { status: "LEAD_PENDING" },
        orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!campaign) {
    return { success: false, error: "Campaign not found" };
  }
  if (campaign.status !== "CAMPAIGN_DRAFT" && campaign.status !== "CAMPAIGN_PAUSED") {
    return {
      success: false,
      error: `Cannot start campaign in ${campaign.status} status`,
    };
  }
  if (campaign.leads.length === 0) {
    return { success: false, error: "No pending leads in campaign" };
  }

  // Build kg_dialer session request with profile overrides
  const profile = campaign.profile;
  const kgPayload = {
    campaign_id: campaignId,
    user_id: userId,
    line_count: campaign.lineCount,
    max_lines: campaign.maxLines,
    leads: campaign.leads.map((l) => ({
      id: l.id,
      phone: l.phone,
      name: l.name,
      max_attempts: l.maxAttempts,
      metadata: l.metadata,
    })),
    profile_overrides: {
      script_config: profile.scriptConfig,
      voice_config: profile.voiceConfig,
      persona_config: profile.personaConfig,
      call_config: profile.callConfig,
      power_dialer_config: profile.powerDialerConfig,
    },
    webhook_url: `${env.CALLING_WEBHOOK_URL}/api/calling/webhooks/twilio`,
    vapi_webhook_url: `${env.CALLING_WEBHOOK_URL}/api/calling/webhooks/vapi`,
  };

  try {
    const response = await fetch(
      `${env.KG_RUNTIME_URL}/dialer/sessions/start`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kgPayload),
      },
    );

    if (!response.ok) {
      const errBody = await response.text();
      return {
        success: false,
        error: `kg_dialer error: ${response.status} ${errBody}`,
      };
    }

    const result = await response.json();

    // Update campaign status
    await prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: "CAMPAIGN_ACTIVE",
        startedAt: campaign.startedAt ?? new Date(),
      },
    });

    return { success: true, sessionId: result.session_id };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to connect to kg_dialer",
    };
  }
}

/**
 * Stop an active power dialer campaign.
 */
export async function stopCampaign(
  userId: string,
  campaignId: string,
): Promise<CampaignStopResult> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, userId },
    select: { id: true, status: true },
  });

  if (!campaign) {
    return { success: false, error: "Campaign not found" };
  }
  if (campaign.status !== "CAMPAIGN_ACTIVE") {
    return { success: false, error: "Campaign is not active" };
  }

  try {
    const response = await fetch(
      `${env.KG_RUNTIME_URL}/dialer/sessions/${campaignId}/stop`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      },
    );

    if (!response.ok) {
      const errBody = await response.text();
      return {
        success: false,
        error: `kg_dialer error: ${response.status} ${errBody}`,
      };
    }

    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "CAMPAIGN_PAUSED" },
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to connect to kg_dialer",
    };
  }
}
