import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { jsonSafe } from '@/lib/jsonSafe'

export const runtime = 'nodejs'

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id } = await ctx.params
  const skill = await prisma.skill.findUnique({
    where: { id },
    include: {
      currentVersion: {
        include: {
          ingestJobs: { take: 1, orderBy: { createdAt: 'desc' } },
          files: { take: 500, orderBy: { path: 'asc' } },
          createdByUser: true,
          installs: { take: 5, orderBy: { installedAt: 'desc' } }
        }
      },
      installs: { take: 10, orderBy: { installedAt: 'desc' } }
    }
  })

  if (!skill) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json(jsonSafe({ skill }))
}
