export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * VAPI webhook handler.
 * Receives events: status-update, end-of-call-report, tool-calls, etc.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message?.type) {
      return NextResponse.json({ error: "Missing message type" }, { status: 400 });
    }

    switch (message.type) {
      case "status-update":
        await handleStatusUpdate(message);
        break;
      case "end-of-call-report":
        await handleEndOfCallReport(message);
        break;
      case "transcript":
        // Live transcript updates — no-op for now, could stream to frontend
        break;
      case "tool-calls":
        return handleToolCalls(message);
      default:
        console.log(`Unhandled VAPI webhook type: ${message.type}`);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("VAPI webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}

async function handleStatusUpdate(message: any) {
  const vapiCallId = message.call?.id;
  if (!vapiCallId) return;

  const statusMap: Record<string, string> = {
    ringing: "RINGING",
    "in-progress": "ANSWERED",
    forwarding: "ANSWERED",
    ended: "COMPLETED",
  };

  const newStatus = statusMap[message.status];
  if (!newStatus) return;

  const data: any = { status: newStatus };
  if (newStatus === "ANSWERED") {
    data.answeredAt = new Date();
  }
  if (newStatus === "COMPLETED") {
    data.endedAt = new Date();
  }

  await prisma.call.updateMany({
    where: { vapiCallId },
    data,
  });
}

async function handleEndOfCallReport(message: any) {
  const vapiCallId = message.call?.id;
  if (!vapiCallId) return;

  const call = await prisma.call.findFirst({
    where: { vapiCallId },
    select: { id: true, initiatedAt: true },
  });
  if (!call) return;

  const endedAt = new Date();
  const durationMs = endedAt.getTime() - call.initiatedAt.getTime();

  // Extract analysis and determine outcome
  const analysis = message.analysis ?? {};
  const transcript = message.transcript ?? message.artifact?.transcript;
  const recordingUrl = message.recordingUrl ?? message.artifact?.recordingUrl;
  const summary = analysis.summary ?? message.summary;

  // Map VAPI end reason to CallOutcome
  const outcome = mapToOutcome(message.endedReason, analysis);

  await prisma.call.update({
    where: { id: call.id },
    data: {
      status: "COMPLETED",
      outcome,
      endedAt,
      durationMs,
      transcript: transcript ? JSON.parse(JSON.stringify(transcript)) : undefined,
      summary,
      recordingUrl,
      analysisJson: analysis ? JSON.parse(JSON.stringify(analysis)) : undefined,
    },
  });

  // Update contact stats if we can find the contact
  const fullCall = await prisma.call.findUnique({
    where: { id: call.id },
    select: { userId: true, toNumber: true },
  });
  if (fullCall) {
    await prisma.contact
      .updateMany({
        where: { userId: fullCall.userId, phone: fullCall.toNumber },
        data: {
          totalCalls: { increment: 1 },
          lastCalledAt: endedAt,
          lastOutcome: outcome,
        },
      })
      .catch(() => {}); // Non-critical
  }
}

type CallOutcome = "BOOKED" | "NOT_INTERESTED" | "FOLLOW_UP" | "NO_ANSWER_OUTCOME" | "VOICEMAIL_LEFT" | "DNC_REQUESTED" | "CALLBACK_REQUESTED" | "TRANSFERRED" | "CALL_ERROR";

function mapToOutcome(
  endedReason: string | undefined,
  analysis: any,
): CallOutcome {
  // Check analysis-based outcome first
  const successEval = analysis?.successEvaluation;
  if (successEval === "true" || successEval === true) return "BOOKED";

  // Map ended reason
  switch (endedReason) {
    case "assistant-ended-call":
    case "customer-ended-call":
      // Check if there was meaningful conversation
      if (analysis?.structuredData?.outcome) {
        const o = analysis.structuredData.outcome.toLowerCase();
        if (o.includes("book") || o.includes("schedule")) return "BOOKED";
        if (o.includes("follow") || o.includes("callback"))
          return "CALLBACK_REQUESTED";
        if (o.includes("not interested") || o.includes("decline"))
          return "NOT_INTERESTED";
        if (o.includes("dnc") || o.includes("remove")) return "DNC_REQUESTED";
      }
      return "FOLLOW_UP";
    case "voicemail":
      return "VOICEMAIL_LEFT";
    case "silence-timed-out":
    case "customer-did-not-answer":
      return "NO_ANSWER_OUTCOME";
    case "phone-call-provider-closed-websocket":
    case "pipeline-error-openai-llm-failed":
    case "pipeline-error-vapi-llm-failed":
      return "CALL_ERROR";
    default:
      return "FOLLOW_UP";
  }
}

function handleToolCalls(message: any) {
  // Handle tool calls from VAPI during conversation
  // e.g., scheduling, CRM lookups
  const toolCalls = message.toolCalls ?? message.toolCallList ?? [];
  const results = toolCalls.map((tc: any) => ({
    toolCallId: tc.id,
    result: JSON.stringify({
      success: true,
      message: "Tool call acknowledged",
    }),
  }));

  return NextResponse.json({ results });
}
