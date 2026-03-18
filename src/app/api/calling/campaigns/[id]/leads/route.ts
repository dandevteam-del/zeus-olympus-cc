export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { AddCampaignLeadSchema } from '@/lib/calling/schemas'
import { z } from 'zod'

async function getUser() {
  if (env.AUTH_DISABLED) {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } })
    return admin?.id ?? null
  }
  const session = await getServerSession(authOptions)
  return (session?.user as any)?.id ?? null
}

const AddLeadsRequestSchema = z.object({
  leads: z.array(AddCampaignLeadSchema),
})

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: campaignId } = await context.params

    // Verify campaign belongs to user
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, userId },
      select: { id: true },
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Parse pagination and filter params
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)))
    const status = searchParams.get('status') ?? undefined
    const skip = (page - 1) * limit

    const where: Record<string, unknown> = { campaignId }
    if (status) {
      where.status = status
    }

    const [leads, total] = await Promise.all([
      prisma.campaignLead.findMany({
        where,
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        skip,
        take: limit,
      }),
      prisma.campaignLead.count({ where }),
    ])

    return NextResponse.json({
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Failed to list campaign leads:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const userId = await getUser()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: campaignId } = await context.params

    // Verify campaign belongs to user
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, userId },
      select: { id: true, status: true },
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    if (campaign.status === 'CAMPAIGN_ARCHIVED') {
      return NextResponse.json(
        { error: 'Cannot add leads to an archived campaign' },
        { status: 400 },
      )
    }

    const body = await request.json()
    const parsed = AddLeadsRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { leads: leadsInput } = parsed.data

    // Create all leads in a transaction and update totalLeads count
    const result = await prisma.$transaction(async (tx) => {
      const createdLeads = await tx.campaignLead.createMany({
        data: leadsInput.map((lead) => ({
          campaignId,
          phone: lead.phone,
          name: lead.name,
          email: lead.email,
          company: lead.company,
          priority: lead.priority,
          maxAttempts: lead.maxAttempts,
          metadata: lead.metadata ?? {},
          status: 'LEAD_PENDING',
          attempts: 0,
        })),
      })

      // Update campaign totalLeads count
      const totalLeads = await tx.campaignLead.count({ where: { campaignId } })
      await tx.campaign.update({
        where: { id: campaignId },
        data: { totalLeads },
      })

      return { count: createdLeads.count, totalLeads }
    })

    return NextResponse.json(
      {
        added: result.count,
        totalLeads: result.totalLeads,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('Failed to add campaign leads:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
