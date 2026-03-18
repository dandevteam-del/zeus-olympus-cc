export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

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

/** GET /api/calling/calls/[id] — Full call detail with transcript. */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;

    const call = await prisma.call.findFirst({
      where: { id, userId },
      include: {
        profile: { select: { id: true, name: true, mode: true } },
        phonePool: {
          select: { id: true, phoneNumber: true, friendlyName: true },
        },
      },
    });

    if (!call)
      return NextResponse.json({ error: "Call not found" }, { status: 404 });

    return NextResponse.json({ call });
  } catch (error) {
    console.error("Failed to get call:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
