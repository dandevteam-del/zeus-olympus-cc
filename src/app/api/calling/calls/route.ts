export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { InitiateCallSchema } from "@/lib/calling/schemas";
import { executeRapidDial } from "@/lib/calling/call-executor";

async function getUser() {
  if (env.AUTH_DISABLED) {
    const admin = await prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });
    return admin?.id ?? null;
  }
  const session = await getServerSession(authOptions);
  return (session?.user as any)?.id ?? null;
}

/** GET /api/calling/calls — List call history. */
export async function GET(request: NextRequest) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = Math.min(
      parseInt(searchParams.get("limit") ?? "50", 10),
      100,
    );
    const status = searchParams.get("status");
    const outcome = searchParams.get("outcome");
    const profileId = searchParams.get("profileId");

    const where: any = { userId };
    if (status) where.status = status;
    if (outcome) where.outcome = outcome;
    if (profileId) where.profileId = profileId;

    const [calls, total] = await Promise.all([
      prisma.call.findMany({
        where,
        orderBy: { initiatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          toNumber: true,
          fromNumber: true,
          status: true,
          outcome: true,
          initiatedAt: true,
          durationMs: true,
          summary: true,
          profileId: true,
          profile: { select: { name: true } },
        },
      }),
      prisma.call.count({ where }),
    ]);

    return NextResponse.json({
      calls,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Failed to list calls:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/** POST /api/calling/calls — Initiate a rapid dial call. */
export async function POST(request: NextRequest) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = InitiateCallSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const result = await executeRapidDial(
      userId,
      parsed.data.profileId,
      parsed.data.toNumber,
      parsed.data.contactId,
      parsed.data.context,
    );

    if (!result.success) {
      return NextResponse.json(
        {
          error: result.error,
          callId: result.callId,
          complianceWarnings: result.complianceWarnings,
        },
        { status: 422 },
      );
    }

    return NextResponse.json(
      {
        callId: result.callId,
        vapiCallId: result.vapiCallId,
        fromNumber: result.fromNumber,
        status: "initiated",
        complianceWarnings: result.complianceWarnings,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to initiate call:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
