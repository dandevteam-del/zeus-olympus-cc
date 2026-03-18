import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import Busboy from 'busboy'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { authOptions, requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ingestQueue } from '@/lib/queue'
import { env } from '@/lib/env'
import { auditLog } from '@/lib/audit'
import { appLog } from '@/lib/log'
import { rawZipPath, ensureDir } from '@/lib/storage'
import { sha256File } from '@/lib/hash'

export const runtime = 'nodejs'

const FieldsSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1)
})

async function parseMultipart(req: Request): Promise<{ fields: Record<string, string>; zipTempPath: string; zipSize: number }> {
  const contentType = req.headers.get('content-type')
  if (!contentType?.includes('multipart/form-data')) throw new Error('expected multipart/form-data')

  // Put temp uploads under STORAGE_ROOT so we can atomically move into raw/ (same filesystem).
  const tmpDir = path.join(env.STORAGE_ROOT, '.tmp')
  await fsp.mkdir(tmpDir, { recursive: true })
  const tmpZip = path.join(tmpDir, `upload-${Date.now()}-${Math.random().toString(16).slice(2)}.zip`)

  const fields: Record<string, string> = {}
  let gotFile = false
  let zipSize = 0

  const bb = Busboy({ headers: Object.fromEntries(req.headers.entries()) })

  const arrayBuffer = await req.arrayBuffer()
  const buf = Buffer.from(arrayBuffer)

  await new Promise<void>((resolve, reject) => {
    bb.on('file', (_name, file, info) => {
      const { filename } = info
      if (!filename?.toLowerCase().endsWith('.zip')) {
        file.resume()
        reject(new Error('file must be .zip'))
        return
      }
      gotFile = true

      const out = fs.createWriteStream(tmpZip)
      file.on('data', (chunk: Buffer) => {
        zipSize += chunk.length
        if (zipSize > env.MAX_ZIP_BYTES) {
          file.unpipe(out)
          out.destroy()
          file.resume()
          reject(new Error(`ZIP too large: > ${env.MAX_ZIP_BYTES}`))
          return
        }
      })
      file.on('error', reject)
      out.on('error', reject)
      out.on('finish', resolve)
      file.pipe(out)
    })

    bb.on('field', (name, val) => {
      fields[name] = val
    })

    bb.on('error', reject)
    bb.on('finish', () => {
      if (!gotFile) reject(new Error('missing zip file'))
    })

    bb.end(buf)
  })

  return { fields, zipTempPath: tmpZip, zipSize }
}

export async function POST(req: Request) {
  let actorId: string | null = null
  let role: unknown = null

  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    actorId = (session?.user as any)?.id ?? null
    role = (session?.user as any)?.role
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    if (!requireAdmin(role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  } else {
    // Local/dev: act as the seeded admin user.
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } })
    if (!admin?.id) return NextResponse.json({ error: 'no admin user seeded' }, { status: 500 })
    actorId = admin.id
    role = 'ADMIN'
  }

  try {
    const { fields, zipTempPath } = await parseMultipart(req)
    const parsed = FieldsSchema.parse({ name: fields.name, description: fields.description })

    const existing = await prisma.skill.findUnique({ where: { name: parsed.name } })
    const skill = existing
      ? await prisma.skill.update({ where: { id: existing.id }, data: { description: parsed.description } })
      : await prisma.skill.create({ data: { name: parsed.name, description: parsed.description, status: 'DRAFT' } })

    if (!existing) {
      await auditLog({ actorId, actionType: 'skill_created', skillId: skill.id, details: { name: skill.name } })
    }

    const zipSha256 = await sha256File(zipTempPath)
    const dup = await prisma.skillVersion.findFirst({ where: { skillId: skill.id, zipSha256 } })
    if (dup) {
      await fsp.rm(zipTempPath, { force: true })
      await appLog({ level: 'INFO', message: 'duplicate zip upload', meta: { skillId: skill.id, zipSha256 } })
      return NextResponse.json({ ok: true, skillId: skill.id, skillVersionId: dup.id, message: 'Duplicate ZIP detected.' })
    }

    const last = await prisma.skillVersion.findFirst({ where: { skillId: skill.id }, orderBy: { versionNumber: 'desc' } })
    const nextVersion = (last?.versionNumber ?? 0) + 1

    const skillVersion = await prisma.skillVersion.create({
      data: {
        skillId: skill.id,
        versionNumber: nextVersion,
        notes: null,
        zipSha256,
        storagePath: '',
        fileCount: 0,
        totalSize: 0,
        metadataJson: {},
        createdBy: actorId!
      }
    })

    const job = await prisma.ingestJob.create({ data: { skillId: skill.id, skillVersionId: skillVersion.id, status: 'PENDING' } })

    const rawPath = rawZipPath(skill.id, skillVersion.id)
    await ensureDir(path.dirname(rawPath))
    try {
      await fsp.rename(zipTempPath, rawPath)
    } catch (e: any) {
      // Fallback for cross-device moves (shouldn't happen if tmp is under STORAGE_ROOT).
      if (e?.code === 'EXDEV') {
        await fsp.copyFile(zipTempPath, rawPath)
        await fsp.rm(zipTempPath, { force: true })
      } else {
        throw e
      }
    }

    await prisma.skillVersion.update({ where: { id: skillVersion.id }, data: { storagePath: rawPath } })

    await ingestQueue.add('ingest-skill-version', { skillVersionId: skillVersion.id, ingestJobId: job.id }, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } })

    await auditLog({ actorId, actionType: 'skill_updated', skillId: skill.id, skillVersionId: skillVersion.id, details: { versionNumber: nextVersion, zipSha256 } })
    await appLog({ level: 'INFO', message: 'skill uploaded', meta: { skillId: skill.id, versionNumber: nextVersion } })

    return NextResponse.json({ ok: true, skillId: skill.id, skillVersionId: skillVersion.id })
  } catch (e: any) {
    await appLog({ level: 'ERROR', message: 'upload failed', meta: { error: e?.message ?? String(e) } })
    return NextResponse.json({ error: e?.message ?? 'error' }, { status: 400 })
  }
}

export async function GET() {
  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const skills = await prisma.skill.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      currentVersion: true,
      versions: { take: 1, orderBy: { createdAt: 'desc' }, include: { createdByUser: true } }
    }
  })

  return NextResponse.json({
    skills: skills.map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      status: s.status,
      currentVersionNumber: s.currentVersion?.versionNumber ?? null,
      updatedAt: s.updatedAt,
      lastUploadedBy: s.versions[0]?.createdByUser?.email ?? null
    }))
  })
}
