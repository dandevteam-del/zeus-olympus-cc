import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const level = searchParams.get('level') || undefined
    const q = searchParams.get('q') || undefined
    const limit = Math.min(Number(searchParams.get('limit') || '100'), 500)
    const offset = Number(searchParams.get('offset') || '0')

    const where: any = {}
    if (level) where.level = level
    if (q) where.message = { contains: q, mode: 'insensitive' }

    const [logs, total] = await Promise.all([
      prisma.appLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.appLog.count({ where }),
    ])

    return NextResponse.json({ logs, total, limit, offset })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { level, message, meta } = await req.json()

    if (!message) {
      return NextResponse.json({ error: 'message required' }, { status: 400 })
    }

    const log = await prisma.appLog.create({
      data: {
        level: level || 'INFO',
        message,
        metaJson: meta || {},
      },
    })

    return NextResponse.json({ log })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
