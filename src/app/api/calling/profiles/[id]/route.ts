export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { UpdateProfileSchema } from "@/lib/calling/schemas";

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

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;

    const profile = await prisma.rapidDialingProfile.findFirst({
      where: { id, userId },
      include: { _count: { select: { calls: true, campaigns: true } } },
    });

    if (!profile)
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 },
      );

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("Failed to get profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.rapidDialingProfile.findFirst({
      where: { id, userId },
      select: { id: true, version: true },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 },
      );

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.mode !== undefined) data.mode = parsed.data.mode;
    if (parsed.data.scriptConfig !== undefined)
      data.scriptConfig = parsed.data.scriptConfig;
    if (parsed.data.voiceConfig !== undefined)
      data.voiceConfig = parsed.data.voiceConfig;
    if (parsed.data.personaConfig !== undefined)
      data.personaConfig = parsed.data.personaConfig;
    if (parsed.data.callConfig !== undefined)
      data.callConfig = parsed.data.callConfig;
    if (parsed.data.powerDialerConfig !== undefined)
      data.powerDialerConfig = parsed.data.powerDialerConfig;

    // Bump version on any config change
    data.version = existing.version + 1;

    const profile = await prisma.rapidDialingProfile.update({
      where: { id },
      data,
    });

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("Failed to update profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;

    const existing = await prisma.rapidDialingProfile.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 },
      );

    // Soft delete
    const profile = await prisma.rapidDialingProfile.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("Failed to archive profile:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
