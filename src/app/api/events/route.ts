import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ingestQueue } from '@/lib/queue'
import { env } from '@/lib/env'
import { jsonSafe } from '@/lib/jsonSafe'

export const runtime = 'nodejs'

// Simple SSE endpoint that polls DB/queue and streams snapshots.
// This mirrors the control panel "live status" behavior without introducing websockets.
export async function GET() {
  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return new Response('unauthorized', { status: 401 })
  }

  const encoder = new TextEncoder()
  let closed = false

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\n`))
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      send('hello', { ok: true, ts: Date.now() })

      while (!closed) {
        try {
          const [jobCounts, lastLogs, lastJobs] = await Promise.all([
            ingestQueue.getJobCounts('waiting', 'active', 'completed', 'failed'),
            prisma.appLog.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
            prisma.ingestJob.findMany({ orderBy: { createdAt: 'desc' }, take: 20, include: { skill: true, skillVersion: true } })
          ])

          send(
            'status',
            jsonSafe({
              ts: Date.now(),
              queue: jobCounts,
              jobs: lastJobs.map(j => ({
                id: j.id,
                status: j.status,
                skill: j.skill?.name ?? null,
                version: j.skillVersion?.versionNumber ?? null,
                createdAt: j.createdAt
              })),
              logs: lastLogs.map(l => ({ id: l.id, level: l.level, message: l.message, createdAt: l.createdAt }))
            })
          )
        } catch (e: any) {
          // keep stream alive; emit error event
          send('error', { ts: Date.now(), message: e?.message ?? String(e) })
        }

        await new Promise(r => setTimeout(r, 1500))
      }

      controller.close()
    },
    cancel() {
      closed = true
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    }
  })
}
