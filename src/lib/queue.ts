import { Queue } from 'bullmq'
import IORedis from 'ioredis'
import { env } from '@/lib/env'

export const redis = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null })

export const ingestQueue = new Queue('ingest', { connection: redis as any })
