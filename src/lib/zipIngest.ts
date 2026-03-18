import fs from 'node:fs/promises'
import fssync from 'node:fs'
import path from 'node:path'
import unzipper from 'unzipper'
import { allowedExtensionsSet, env } from '@/lib/env'
import { sha256File } from '@/lib/hash'

export type ExtractedFile = { path: string; sha256: string; size: number }

function isSafeRelative(p: string) {
  const normalized = p.replace(/\\/g, '/')
  if (normalized.startsWith('/') || normalized.startsWith('..') || normalized.includes('/../')) return false
  if (normalized.includes('\u0000')) return false
  return true
}

function assertWithin(root: string, target: string) {
  const resolvedRoot = path.resolve(root)
  const resolvedTarget = path.resolve(target)
  if (!resolvedTarget.startsWith(resolvedRoot + path.sep) && resolvedTarget !== resolvedRoot) {
    throw new Error(`zip-slip detected: ${resolvedTarget} not under ${resolvedRoot}`)
  }
}

export async function safeExtractZip(params: {
  zipPath: string
  extractTo: string
}): Promise<{ files: ExtractedFile[]; totalSize: number; fileCount: number; manifest: any | null }> {
  const { zipPath, extractTo } = params
  const allowed = allowedExtensionsSet()

  const zipStat = await fs.stat(zipPath)
  if (zipStat.size > env.MAX_ZIP_BYTES) throw new Error(`ZIP too large: ${zipStat.size} > ${env.MAX_ZIP_BYTES}`)

  await fs.rm(extractTo, { recursive: true, force: true })
  await fs.mkdir(extractTo, { recursive: true })

  let totalSize = 0
  let fileCount = 0
  const files: ExtractedFile[] = []
  let manifest: any | null = null

  const directory = await unzipper.Open.file(zipPath)

  for (const entry of directory.files) {
    const entryPath = entry.path.replace(/\\/g, '/')
    if (!isSafeRelative(entryPath)) throw new Error(`unsafe entry path: ${entryPath}`)

    if (entry.type === 'Directory') {
      const dirTarget = path.join(extractTo, entryPath)
      assertWithin(extractTo, dirTarget)
      await fs.mkdir(dirTarget, { recursive: true })
      continue
    }

    const unixPerm = (entry as any).vars?.unixPermissions
    const isSymlink = typeof unixPerm === 'number' && (unixPerm & 0o170000) === 0o120000
    if (isSymlink) throw new Error(`symlink entry not allowed: ${entryPath}`)

    const ext = path.extname(entryPath).toLowerCase()
    if (allowed && ext && !allowed.has(ext)) throw new Error(`file extension not allowed: ${entryPath}`)

    const outPath = path.join(extractTo, entryPath)
    assertWithin(extractTo, outPath)
    await fs.mkdir(path.dirname(outPath), { recursive: true })

    const readStream = entry.stream()
    const writeStream = fssync.createWriteStream(outPath, { flags: 'w' })

    await new Promise<void>((resolve, reject) => {
      readStream.on('data', (chunk: Buffer) => {
        totalSize += chunk.length
        if (totalSize > env.MAX_EXTRACTED_BYTES) {
          readStream.destroy(new Error(`extracted content too large: > ${env.MAX_EXTRACTED_BYTES}`))
        }
      })
      readStream.on('error', reject)
      writeStream.on('error', reject)
      writeStream.on('finish', resolve)
      readStream.pipe(writeStream)
    })

    fileCount += 1
    const stat = await fs.stat(outPath)
    const sha256 = await sha256File(outPath)
    files.push({ path: entryPath, sha256, size: stat.size })

    if (entryPath === 'manifest.json') {
      try {
        manifest = JSON.parse(await fs.readFile(outPath, 'utf8'))
      } catch {
        manifest = null
      }
    }
  }

  return { files, totalSize, fileCount, manifest }
}
