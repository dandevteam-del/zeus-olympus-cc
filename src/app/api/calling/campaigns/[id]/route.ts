export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { z } from 'zod'

async function getUser() {
  if (env.AUTH_DISABLED) {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } })
    return admin?.id ?? null
  }
  const session = await getServerSession(authOptions)
  return (session?.user as any)?.id ?? null
}

const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  CAMPAIGN_DRAFT: ['CAMPAIGN_ACTIVE', 'CAMPAIGN_ARCHIVED'],
  CAMPAIGN_ACTIVE: ['CAMPAIGN_PAUSED', 'CAMPAIGN_ARCHIVED'],
  CAMPAIGN_PAUSED: ['CAMPAIGN_ACTIVE', 'CAMPAIGN_ARCHIVED'],
  CAMPAIGN_ARCHIVED: [],
}

const UpdateCampaignSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  lineCount: z.number().int().min(1).max(5).optional(),
  status: z
    .enum(['CAMPAIGN_DRAFT', 'CAMPAIGN_ACTIVE', 'CAMPAIGN_PAUSED', 'CAMPAIGN_ARCHIVED'])
    .optional(),
})

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    const campaign = await prisma.campaign.findFirst({
      where: { id, userId },
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Gather lead summary stats
    const leadStats = await prisma.campaignLead.groupBy({
      by: ['status'],
      where: { campaignId: id },
      _count: { status: true },
    })

    const summary: Record<string, number> = {}
    let totalLeads = 0
    for (const stat of leadStats) {
      summary[stat.status] = stat._count.status
      totalLeads += stat._count.status
    }

    return NextResponse.json({
      campaign,
      leadSummary: {
        total: totalLeads,
        byStatus: summary,
      },
    })
  } catch (error) {
    console.error('Failed to get campaign:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    const body = await request.json()
    const parsed = UpdateCampaignSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const existing = await prisma.campaign.findFirst({
      where: { id, userId },
      select: { id: true, status: true },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Validate status transition if status is being changed
    if (parsed.data.status && parsed.data.status !== existing.status) {
      const allowed = VALID_STATUS_TRANSITIONS[existing.status] ?? []
      if (!allowed.includes(parsed.data.status)) {
        return NextResponse.json(
          {
            error: `Invalid status transition from ${existing.status} to ${parsed.data.status}`,
          },
          { status: 400 },
        )
      }
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.lineCount !== undefined && { lineCount: parsed.data.lineCount }),
        ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      },
    })

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('Failed to update campaign:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    const existing = await prisma.campaign.findFirst({
      where: { id, userId },
      select: { id: true },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: { status: 'CAMPAIGN_ARCHIVED' },
    })

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('Failed to archive campaign:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
