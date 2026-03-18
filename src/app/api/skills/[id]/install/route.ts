import { NextResponse } from 'next/server'
import path from 'node:path'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'
import { validateExtractedSkill, installSkillToWorkspace } from '@/lib/skillInstall'

export const runtime = 'nodejs'

// Installs the current ingested version into the Zeus workspace skills directory.
// Auth is currently bypassed via AUTH_DISABLED. When auth is re-enabled, gate this.
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id: skillId } = await ctx.params

  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    include: {
      currentVersion: {
        include: { ingestJobs: { take: 1, orderBy: { createdAt: 'desc' } } }
      }
    }
  })

  if (!skill) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (!skill.currentVersion) return NextResponse.json({ error: 'no current version' }, { status: 400 })

  const job = skill.currentVersion.ingestJobs?.[0]
  if (!job || job.status !== 'SUCCEEDED') {
    return NextResponse.json({ error: 'current version not ingested yet' }, { status: 400 })
  }

  const extractedPath = (skill.currentVersion.metadataJson as any)?.extractedPath as string | undefined
  if (!extractedPath) return NextResponse.json({ error: 'missing extractedPath (ingest metadata)' }, { status: 400 })

  const validation = await validateExtractedSkill({ extractedPath })
  if (!validation.ok) {
    return NextResponse.json({ error: `invalid skill package: missing ${validation.missing.join(', ')}` }, { status: 400 })
  }

  const skillsRoot = path.resolve(process.cwd(), env.SKILLS_WORKSPACE_ROOT)
  const { install, installPath, archivePath, skillKey } = await installSkillToWorkspace({
    skillId: skill.id,
    skillName: skill.name,
    skillVersionId: skill.currentVersion.id,
    versionNumber: skill.currentVersion.versionNumber,
    extractedPath,
    skillsRoot
  })

  return NextResponse.json({
    ok: true,
    install,
    installedTo: installPath,
    archivedTo: archivePath,
    skillKey,
    nextSteps: {
      verifySkill: 'zeus skills list',
      restartGateway: 'zeus gateway restart'
    }
  })
}
