export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { CreatePersonaTemplateSchema } from '@/lib/calling/schemas'

async function getUser() {
  if (env.AUTH_DISABLED) {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } })
    return admin?.id ?? null
  }
  const session = await getServerSession(authOptions)
  return (session?.user as any)?.id ?? null
}

export async function GET() {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const templates = await prisma.personaTemplate.findMany({
      where: {
        OR: [
          { userId },
          { userId: null },
        ],
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ templates })
  } catch (error) {
    console.error('Failed to list persona templates:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = CreatePersonaTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { name, description, personaConfig } = parsed.data

    const template = await prisma.personaTemplate.create({
      data: {
        userId,
        name,
        description,
        config: personaConfig,
      },
    })

    return NextResponse.json({ template }, { status: 201 })
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'A persona template with that name already exists' }, { status: 409 })
    }
    console.error('Failed to create persona template:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
