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
import { jsonSafe } from '@/lib/jsonSafe'

export const runtime = 'nodejs'

const FieldsSchema = z.object({ notes: z.string().optional().nullable() })

async function parseMultipart(req: Request): Promise<{ fields: Record<string, string>; zipTempPath: string }> {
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
        file.resume(); reject(new Error('file must be .zip')); return
      }
      gotFile = true
      const out = fs.createWriteStream(tmpZip)
      file.on('data', (chunk: Buffer) => {
        zipSize += chunk.length
        if (zipSize > env.MAX_ZIP_BYTES) {
          file.unpipe(out); out.destroy(); file.resume(); reject(new Error(`ZIP too large: > ${env.MAX_ZIP_BYTES}`)); return
        }
      })
      file.on('error', reject)
      out.on('error', reject)
      out.on('finish', resolve)
      file.pipe(out)
    })

    bb.on('field', (name, val) => { fields[name] = val })
    bb.on('error', reject)
    bb.on('finish', () => { if (!gotFile) reject(new Error('missing zip file')) })
    bb.end(buf)
  })

  return { fields, zipTempPath: tmpZip }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let actorId: string | null = null
  let role: unknown = null

  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    actorId = (session?.user as any)?.id ?? null
    role = (session?.user as any)?.role
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    if (!requireAdmin(role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  } else {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } })
    if (!admin?.id) return NextResponse.json({ error: 'no admin user seeded' }, { status: 500 })
    actorId = admin.id
    role = 'ADMIN'
  }

  const { id: skillId } = await ctx.params
  const skill = await prisma.skill.findUnique({ where: { id: skillId } })
  if (!skill) return NextResponse.json({ error: 'not found' }, { status: 404 })

  try {
    const { fields, zipTempPath } = await parseMultipart(req)
    const parsed = FieldsSchema.parse({ notes: fields.notes })

    const zipSha256 = await sha256File(zipTempPath)
    const dup = await prisma.skillVersion.findFirst({ where: { skillId, zipSha256 } })
    if (dup) {
      await fsp.rm(zipTempPath, { force: true })
      return NextResponse.json({ ok: true, skillId, skillVersionId: dup.id, message: 'Duplicate ZIP detected.' })
    }

    const last = await prisma.skillVersion.findFirst({ where: { skillId }, orderBy: { versionNumber: 'desc' } })
    const nextVersion = (last?.versionNumber ?? 0) + 1

    const skillVersion = await prisma.skillVersion.create({
      data: {
        skillId,
        versionNumber: nextVersion,
        notes: parsed.notes ?? null,
        zipSha256,
        storagePath: '',
        fileCount: 0,
        totalSize: 0,
        metadataJson: {},
        createdBy: actorId!
      }
    })

    const job = await prisma.ingestJob.create({ data: { skillId, skillVersionId: skillVersion.id, status: 'PENDING' } })

    const rawPath = rawZipPath(skillId, skillVersion.id)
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

    await auditLog({ actorId, actionType: 'skill_updated', skillId, skillVersionId: skillVersion.id, details: { versionNumber: nextVersion } })
    await appLog({ level: 'INFO', message: 'skill version uploaded', meta: { skillId, versionNumber: nextVersion } })

    return NextResponse.json({ ok: true, skillId, skillVersionId: skillVersion.id })
  } catch (e: any) {
    await appLog({ level: 'ERROR', message: 'version upload failed', meta: { error: e?.message ?? String(e), skillId } })
    return NextResponse.json({ error: e?.message ?? 'error' }, { status: 400 })
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!env.AUTH_DISABLED) {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id: skillId } = await ctx.params
  const versions = await prisma.skillVersion.findMany({
    where: { skillId },
    orderBy: { versionNumber: 'desc' },
    include: { createdByUser: true }
  })

  return NextResponse.json(jsonSafe({ versions }))
}
