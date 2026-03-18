export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { CreateCampaignSchema } from '@/lib/calling/schemas'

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

    const campaigns = await prisma.campaign.findMany({
      where: { userId },
      include: {
        _count: {
          select: { leads: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const result = campaigns.map((campaign) => ({
      ...campaign,
      leadCount: campaign._count.leads,
      _count: undefined,
    }))

    return NextResponse.json({ campaigns: result })
  } catch (error) {
    console.error('Failed to list campaigns:', error)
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
    const parsed = CreateCampaignSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { name, profileId, lineCount, maxLines } = parsed.data

    // Verify profileId belongs to user
    const profile = await prisma.rapidDialingProfile.findFirst({
      where: { id: profileId, userId },
      select: { id: true },
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found or does not belong to user' },
        { status: 404 },
      )
    }

    const campaign = await prisma.campaign.create({
      data: {
        userId,
        profileId,
        name,
        lineCount,
        maxLines,
        status: 'CAMPAIGN_DRAFT',
        totalLeads: 0,
      },
    })

    return NextResponse.json({ campaign }, { status: 201 })
  } catch (error) {
    console.error('Failed to create campaign:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
