import { z } from 'zod'

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),

  // Set AUTH_DISABLED=1 to bypass auth for local testing.
  AUTH_DISABLED: z.coerce.boolean().default(false),

  NEXTAUTH_SECRET: z.string().min(1),
  NEXTAUTH_URL: z.string().min(1).optional(),

  STORAGE_ROOT: z.string().default('./storage'),

  // Where validated, extracted skills are installed for the Zeus workspace to load.
  // Recommended: the agent workspace's ./skills directory (mounted into this container).
  SKILLS_WORKSPACE_ROOT: z.string().default('./skills'),
  MAX_ZIP_BYTES: z.coerce.number().default(50 * 1024 * 1024),
  MAX_EXTRACTED_BYTES: z.coerce.number().default(250 * 1024 * 1024),
  ALLOWED_EXTENSIONS: z.string().default(''),
  LOG_RETENTION_DAYS: z.coerce.number().default(14)
})

type Env = z.infer<typeof EnvSchema>

// Build-safe: return defaults during next build, validate at runtime
function buildEnv(): Env {
  // During next build (no real DB), return safe defaults
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return {
      DATABASE_URL: process.env.DATABASE_URL || 'postgresql://placeholder',
      REDIS_URL: process.env.REDIS_URL || 'redis://placeholder',
      AUTH_DISABLED: true,
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'build-placeholder-secret-not-for-prod',
      NEXTAUTH_URL: process.env.NEXTAUTH_URL,
      STORAGE_ROOT: process.env.STORAGE_ROOT || './storage',
      SKILLS_WORKSPACE_ROOT: process.env.SKILLS_WORKSPACE_ROOT || './skills',
      MAX_ZIP_BYTES: 50 * 1024 * 1024,
      MAX_EXTRACTED_BYTES: 250 * 1024 * 1024,
      ALLOWED_EXTENSIONS: '',
      LOG_RETENTION_DAYS: 14
    }
  }
  return EnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    REDIS_URL: process.env.REDIS_URL,
    AUTH_DISABLED: process.env.AUTH_DISABLED,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    STORAGE_ROOT: process.env.STORAGE_ROOT,
    SKILLS_WORKSPACE_ROOT: process.env.SKILLS_WORKSPACE_ROOT,
    MAX_ZIP_BYTES: process.env.MAX_ZIP_BYTES,
    MAX_EXTRACTED_BYTES: process.env.MAX_EXTRACTED_BYTES,
    ALLOWED_EXTENSIONS: process.env.ALLOWED_EXTENSIONS,
    LOG_RETENTION_DAYS: process.env.LOG_RETENTION_DAYS
  })
}

let _env: Env | null = null
export const env: Env = new Proxy({} as any, {
  get(_target, prop) {
    if (!_env) _env = buildEnv()
    return (_env as any)[prop]
  }
})

export function allowedExtensionsSet(): Set<string> | null {
  const raw = env.ALLOWED_EXTENSIONS?.trim()
  if (!raw) return null
  const exts = raw.split(',').map(s => s.trim()).filter(Boolean)
  return new Set(exts.map(e => (e.startsWith('.') ? e.toLowerCase() : `.${e.toLowerCase()}`)))
}
