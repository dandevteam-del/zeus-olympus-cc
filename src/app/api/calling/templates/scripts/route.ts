export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { CreateScriptTemplateSchema } from '@/lib/calling/schemas'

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

    const templates = await prisma.scriptTemplate.findMany({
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
    console.error('Failed to list script templates:', error)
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
    const parsed = CreateScriptTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { name, description, scriptConfig } = parsed.data

    const template = await prisma.scriptTemplate.create({
      data: {
        userId,
        name,
        description,
        flowType: scriptConfig.flowType,
        nodes: scriptConfig.nodes,
      },
    })

    return NextResponse.json({ template }, { status: 201 })
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'A script template with that name already exists' }, { status: 409 })
    }
    console.error('Failed to create script template:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
