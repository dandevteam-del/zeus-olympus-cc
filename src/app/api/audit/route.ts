import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { jsonSafe } from '@/lib/jsonSafe'

export const runtime = 'nodejs'

export async function GET() {
  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { actor: true, skill: true, skillVersion: true }
  })

  return NextResponse.json(jsonSafe({ logs }))
}
