export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { CreateContactSchema } from "@/lib/calling/schemas";
import { createHash } from "crypto";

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

function hashPhone(phone: string): string {
  return createHash("sha256").update(phone).digest("hex");
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getUser();
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const dncOnly = searchParams.get("dnc") === "true";
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "50", 10), 100);

    const where: any = { userId };
    if (dncOnly) where.dncListed = true;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
        { email: { contains: search, mode: "insensitive" } },
        { company: { contains: search, mode: "insensitive" } },
      ];
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.contact.count({ where }),
    ]);

    return NextResponse.json({
      contacts,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Failed to list contacts:", error);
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
    const parsed = CreateContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const contact = await prisma.contact.create({
      data: {
        userId,
        phone: parsed.data.phone,
        phoneHash: hashPhone(parsed.data.phone),
        name: parsed.data.name,
        email: parsed.data.email,
        company: parsed.data.company,
        consentType: parsed.data.consentType,
        consentDate: parsed.data.consentDate
          ? new Date(parsed.data.consentDate)
          : undefined,
        metadata: parsed.data.metadata,
      },
    });

    return NextResponse.json({ contact }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Contact with this phone already exists" },
        { status: 409 },
      );
    }
    console.error("Failed to create contact:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
