export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { z } from "zod";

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

const UpdateContactSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional().nullable(),
  company: z.string().max(255).optional().nullable(),
  consentType: z.enum(["PEWC", "EXPRESS", "NONE"]).optional(),
  consentDate: z.string().datetime().optional().nullable(),
  consentMethod: z.string().optional().nullable(),
  consentScope: z.string().optional().nullable(),
  dncListed: z.boolean().optional(),
  optOutDate: z.string().datetime().optional().nullable(),
  optOutMethod: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.any()).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;

    const contact = await prisma.contact.findFirst({
      where: { id, userId },
    });

    if (!contact)
      return NextResponse.json(
        { error: "Contact not found" },
        { status: 404 },
      );

    // Get recent call history for this contact
    const recentCalls = await prisma.call.findMany({
      where: { userId, toNumber: contact.phone },
      orderBy: { initiatedAt: "desc" },
      take: 10,
      select: {
        id: true,
        status: true,
        outcome: true,
        initiatedAt: true,
        durationMs: true,
        summary: true,
      },
    });

    return NextResponse.json({ contact, recentCalls });
  } catch (error) {
    console.error("Failed to get contact:", error);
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
    const parsed = UpdateContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.contact.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing)
      return NextResponse.json(
        { error: "Contact not found" },
        { status: 404 },
      );

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.email !== undefined) data.email = parsed.data.email;
    if (parsed.data.company !== undefined) data.company = parsed.data.company;
    if (parsed.data.consentType !== undefined)
      data.consentType = parsed.data.consentType;
    if (parsed.data.consentDate !== undefined)
      data.consentDate = parsed.data.consentDate
        ? new Date(parsed.data.consentDate)
        : null;
    if (parsed.data.consentMethod !== undefined)
      data.consentMethod = parsed.data.consentMethod;
    if (parsed.data.consentScope !== undefined)
      data.consentScope = parsed.data.consentScope;
    if (parsed.data.dncListed !== undefined)
      data.dncListed = parsed.data.dncListed;
    if (parsed.data.optOutDate !== undefined)
      data.optOutDate = parsed.data.optOutDate
        ? new Date(parsed.data.optOutDate)
        : null;
    if (parsed.data.optOutMethod !== undefined)
      data.optOutMethod = parsed.data.optOutMethod;
    if (parsed.data.metadata !== undefined) data.metadata = parsed.data.metadata;

    const contact = await prisma.contact.update({
      where: { id },
      data,
    });

    return NextResponse.json({ contact });
  } catch (error) {
    console.error("Failed to update contact:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
