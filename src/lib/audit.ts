import { prisma } from '@/lib/prisma'

export async function auditLog(params: {
  actorId: string | null
  actionType: string
  skillId?: string | null
  skillVersionId?: string | null
  details?: any
}) {
  const { actorId, actionType, skillId = null, skillVersionId = null, details = {} } = params
  await prisma.auditLog.create({
    data: {
      actorId,
      actionType,
      skillId,
      skillVersionId,
      detailsJson: details
    }
  })
}
