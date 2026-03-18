export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { CreateProfileSchema } from "@/lib/calling/schemas";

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

export async function GET() {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const profiles = await prisma.rapidDialingProfile.findMany({
      where: { userId, status: { not: "ARCHIVED" } },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { calls: true } } },
    });

    return NextResponse.json({
      profiles: profiles.map((p) => ({
        id: p.id,
        name: p.name,
        mode: p.mode,
        status: p.status,
        version: p.version,
        scriptConfig: p.scriptConfig,
        voiceConfig: p.voiceConfig,
        personaConfig: p.personaConfig,
        callConfig: p.callConfig,
        powerDialerConfig: p.powerDialerConfig,
        vapiAssistantId: p.vapiAssistantId,
        callCount: p._count.calls,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Failed to list profiles:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = CreateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const profile = await prisma.rapidDialingProfile.create({
      data: {
        userId,
        name: parsed.data.name,
        mode: parsed.data.mode,
        status: "DRAFT",
        version: 1,
        scriptConfig: parsed.data.scriptConfig,
        voiceConfig: parsed.data.voiceConfig,
        personaConfig: parsed.data.personaConfig,
        callConfig: parsed.data.callConfig,
        powerDialerConfig: parsed.data.powerDialerConfig,
      },
    });

    return NextResponse.json({ profile }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "A profile with that name already exists" },
        { status: 409 },
      );
    }
    console.error("Failed to create profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
