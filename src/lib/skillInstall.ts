import fs from 'node:fs/promises'
import path from 'node:path'
import { prisma } from '@/lib/prisma'

export function slugifySkillName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
    .replace(/--+/g, '-')
}

function isSafeName(name: string) {
  return /^[a-z0-9][a-z0-9-_]*$/.test(name)
}

export async function validateExtractedSkill(params: { extractedPath: string }) {
  const { extractedPath } = params
  const required = ['SKILL.md']
  const missing: string[] = []
  for (const f of required) {
    try {
      await fs.stat(path.join(extractedPath, f))
    } catch {
      missing.push(f)
    }
  }
  return { ok: missing.length === 0, missing }
}

export async function installSkillToWorkspace(params: {
  skillId: string
  skillName: string
  skillVersionId: string
  versionNumber: number
  extractedPath: string
  skillsRoot: string
}) {
  const { skillId, skillName, skillVersionId, versionNumber, extractedPath, skillsRoot } = params

  // The DB name can be human-friendly (spaces, caps). The filesystem name must be safe.
  const skillKey = slugifySkillName(skillName)
  if (!skillKey || !isSafeName(skillKey)) {
    throw new Error(`invalid skill name for filesystem path: ${skillName}`)
  }

  // Zeus expects workspace skills at ./skills/<skillKey>/SKILL.md (not versioned).
  // We keep a versioned archive under ./skills/<skillKey>/.versions/<version> and also materialize
  // the "active" copy at ./skills/<skillKey>/
  const destBase = path.resolve(skillsRoot)
  const destSkillRoot = path.join(destBase, skillKey)
  const destArchive = path.join(destSkillRoot, '.versions', String(versionNumber))

  // 1) archive this version
  await fs.rm(destArchive, { recursive: true, force: true })
  await fs.mkdir(path.dirname(destArchive), { recursive: true })
  await fs.cp(extractedPath, destArchive, { recursive: true, force: true })

  // 2) materialize active copy (wipe all except .versions)
  await fs.mkdir(destSkillRoot, { recursive: true })
  const entries = await fs.readdir(destSkillRoot)
  await Promise.all(
    entries
      .filter(e => e !== '.versions')
      .map(e => fs.rm(path.join(destSkillRoot, e), { recursive: true, force: true }))
  )
  await fs.cp(extractedPath, destSkillRoot, { recursive: true, force: true })

  const installPath = destSkillRoot

  // Record install (points at active copy). We don't auto-activate/restart.
  const install = await prisma.skillInstall.upsert({
    where: { skillVersionId },
    create: {
      skillId,
      skillVersionId,
      versionNumber,
      installPath
    },
    update: {
      versionNumber,
      installPath,
      installedAt: new Date()
    }
  })

  return { install, installPath, archivePath: destArchive, skillKey }
}
