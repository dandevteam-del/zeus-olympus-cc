import { Worker } from 'bullmq'
import IORedis from 'ioredis'
import fs from 'node:fs/promises'

import { env } from '@/lib/env'
import { prisma } from '@/lib/prisma'
import { safeExtractZip } from '@/lib/zipIngest'
import { extractRootPath } from '@/lib/storage'
import { computeDiff } from '@/lib/diff'
import { auditLog } from '@/lib/audit'
import { appLog } from '@/lib/log'

const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null })

async function markJob(ingestJobId: string, status: 'RUNNING' | 'SUCCEEDED' | 'FAILED', errorText?: string | null) {
  const now = new Date()
  await prisma.ingestJob.update({
    where: { id: ingestJobId },
    data: {
      status: status as any,
      startedAt: status === 'RUNNING' ? now : undefined,
      finishedAt: status !== 'RUNNING' ? now : undefined,
      errorText: errorText ?? undefined
    }
  })
}

async function ingestSkillVersion(payload: { skillVersionId: string; ingestJobId: string }) {
  const { skillVersionId, ingestJobId } = payload

  const v = await prisma.skillVersion.findUnique({ where: { id: skillVersionId }, include: { skill: true } })
  if (!v) throw new Error(`skillVersion not found: ${skillVersionId}`)

  await markJob(ingestJobId, 'RUNNING')
  await appLog({ level: 'INFO', message: 'ingest started', meta: { skillId: v.skillId, version: v.versionNumber } })

  await prisma.skillFile.deleteMany({ where: { skillVersionId } })

  const zipPath = v.storagePath
  const extractTo = extractRootPath(v.skillId, v.versionNumber)

  await fs.rm(extractTo, { recursive: true, force: true })
  await fs.mkdir(extractTo, { recursive: true })

  const { files, totalSize, fileCount, manifest } = await safeExtractZip({ zipPath, extractTo })

  await prisma.$transaction(async tx => {
    for (const f of files) {
      await tx.skillFile.create({
        data: {
          skillVersionId,
          path: f.path,
          sha256: f.sha256,
          size: BigInt(f.size)
        }
      })
    }

    const prev = await tx.skillVersion.findFirst({
      where: { skillId: v.skillId, versionNumber: v.versionNumber - 1 },
      include: { files: true }
    })

    const diffSummary = prev
      ? computeDiff({
          prev: prev.files.map(p => ({ path: p.path, sha256: p.sha256 })),
          next: files.map(n => ({ path: n.path, sha256: n.sha256 }))
        })
      : { added: files.map(f => f.path).sort(), removed: [], changed: [] }

    const metadataJson: any = {
      ...(v.metadataJson as any),
      extractedPath: extractTo,
      manifest: manifest ?? null,
      diffSummary
    }

    await tx.skillVersion.update({
      where: { id: skillVersionId },
      data: {
        fileCount,
        totalSize: BigInt(totalSize),
        metadataJson
      }
    })

    await tx.skill.update({ where: { id: v.skillId }, data: { currentVersionId: skillVersionId } })
  })

  await markJob(ingestJobId, 'SUCCEEDED')
  await auditLog({ actorId: null, actionType: 'ingest_succeeded', skillId: v.skillId, skillVersionId: v.id, details: { fileCount, totalSize, extractTo } })
  await appLog({ level: 'INFO', message: 'ingest succeeded', meta: { skillId: v.skillId, version: v.versionNumber, fileCount, totalSize } })
}

const worker = new Worker(
  'ingest',
  async job => {
    const { skillVersionId, ingestJobId } = job.data as any
    try {
      await ingestSkillVersion({ skillVersionId, ingestJobId })
    } catch (err: any) {
      const msg = err?.message ?? String(err)
      try {
        await markJob(ingestJobId, 'FAILED', msg)
      } catch {}
      try {
        const v = await prisma.skillVersion.findUnique({ where: { id: skillVersionId } })
        await auditLog({ actorId: null, actionType: 'ingest_failed', skillId: v?.skillId ?? null, skillVersionId, details: { error: msg } })
      } catch {}
      try {
        await appLog({ level: 'ERROR', message: 'ingest failed', meta: { skillVersionId, error: msg } })
      } catch {}
      throw err
    }
  },
  { connection: connection as any, concurrency: 2 }
)

worker.on('completed', job => console.log('completed', job.id))
worker.on('failed', (job, err) => console.error('failed', job?.id, err?.message))

console.log('Zeus Control Center worker started')
