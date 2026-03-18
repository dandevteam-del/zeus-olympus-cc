export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Twilio webhook handler.
 * Receives status callbacks and AMD results from power dialer calls.
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const params: Record<string, string> = {};
    formData.forEach((value, key) => {
      params[key] = value.toString();
    });

    const callSid = params.CallSid;
    const callStatus = params.CallStatus;
    const amdResult = params.AnsweredBy;

    if (!callSid) {
      return new NextResponse(
        generateTwiml("<?xml version='1.0' encoding='UTF-8'?><Response/>"),
        { headers: { "Content-Type": "text/xml" } },
      );
    }

    // Handle AMD result
    if (amdResult) {
      await handleAmdResult(callSid, amdResult, params);
    }

    // Handle call status updates
    if (callStatus) {
      await handleCallStatus(callSid, callStatus, params);
    }

    // Return empty TwiML
    return new NextResponse(
      "<?xml version='1.0' encoding='UTF-8'?><Response/>",
      { headers: { "Content-Type": "text/xml" } },
    );
  } catch (error) {
    console.error("Twilio webhook error:", error);
    return new NextResponse(
      "<?xml version='1.0' encoding='UTF-8'?><Response/>",
      { headers: { "Content-Type": "text/xml" } },
    );
  }
}

async function handleAmdResult(
  callSid: string,
  amdResult: string,
  params: Record<string, string>,
) {
  const isHuman = amdResult === "human";
  const isMachine = amdResult === "machine_start" || amdResult === "machine_end_beep";

  if (isMachine) {
    // Update call as voicemail
    await prisma.call
      .updateMany({
        where: { twilioCallSid: callSid },
        data: { status: "VOICEMAIL", outcome: "VOICEMAIL_LEFT" },
      })
      .catch(() => {});
  } else if (isHuman) {
    // Update call as answered
    await prisma.call
      .updateMany({
        where: { twilioCallSid: callSid },
        data: { status: "ANSWERED", answeredAt: new Date() },
      })
      .catch(() => {});
  }
}

async function handleCallStatus(
  callSid: string,
  status: string,
  params: Record<string, string>,
) {
  const statusMap: Record<string, string> = {
    initiated: "INITIATED",
    ringing: "RINGING",
    "in-progress": "ANSWERED",
    completed: "COMPLETED",
    busy: "FAILED",
    "no-answer": "NO_ANSWER",
    canceled: "FAILED",
    failed: "FAILED",
  };

  const newStatus = statusMap[status];
  if (!newStatus) return;

  const data: any = { status: newStatus };

  if (newStatus === "ANSWERED") {
    data.answeredAt = new Date();
  }
  if (newStatus === "COMPLETED" || newStatus === "FAILED" || newStatus === "NO_ANSWER") {
    data.endedAt = new Date();
    if (params.CallDuration) {
      data.durationMs = parseInt(params.CallDuration, 10) * 1000;
    }
    if (params.RecordingUrl) {
      data.recordingUrl = params.RecordingUrl;
    }
  }

  // Map terminal statuses to outcomes
  if (newStatus === "NO_ANSWER") {
    data.outcome = "NO_ANSWER_OUTCOME";
  }
  if (newStatus === "FAILED") {
    data.outcome = "CALL_ERROR";
  }

  await prisma.call
    .updateMany({
      where: { twilioCallSid: callSid },
      data,
    })
    .catch(() => {});
}

function generateTwiml(content: string): string {
  return content;
}
