import { prisma } from '@/lib/prisma'

export async function appLog(params: {
  level?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
  message: string
  meta?: any
}) {
  const { level = 'INFO', message, meta = {} } = params
  await prisma.appLog.create({
    data: {
      level: level as any,
      message,
      metaJson: meta
    }
  })
}
