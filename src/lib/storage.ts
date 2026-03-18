import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '@/lib/env'

export function storageRoot() {
  return path.resolve(env.STORAGE_ROOT)
}

export async function ensureDir(p: string) {
  await fs.mkdir(p, { recursive: true })
}

export function rawZipPath(skillId: string, skillVersionId: string) {
  return path.join(storageRoot(), 'raw', skillId, `${skillVersionId}.zip`)
}

export function extractRootPath(skillId: string, versionNumber: number) {
  return path.join(storageRoot(), 'extracted', skillId, String(versionNumber))
}
