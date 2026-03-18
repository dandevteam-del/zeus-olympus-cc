export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { AddPhoneSchema } from "@/lib/calling/schemas";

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

    const phones = await prisma.phonePool.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ phones });
  } catch (error) {
    console.error("Failed to list phone pool:", error);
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
    const parsed = AddPhoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    // Extract area code from E.164 US number
    const num = parsed.data.phoneNumber;
    const areaCode = num.startsWith("+1") && num.length >= 5
      ? num.slice(2, 5)
      : null;

    const phone = await prisma.phonePool.create({
      data: {
        userId,
        phoneNumber: parsed.data.phoneNumber,
        twilioSid: parsed.data.twilioSid,
        vapiPhoneId: parsed.data.vapiPhoneId,
        friendlyName: parsed.data.friendlyName,
        region: parsed.data.region,
        areaCode,
      },
    });

    return NextResponse.json({ phone }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Phone number already exists in pool" },
        { status: 409 },
      );
    }
    console.error("Failed to add phone:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
