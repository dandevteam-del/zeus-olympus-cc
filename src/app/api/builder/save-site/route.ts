import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requireSession } from '@/lib/auth'

/** Root of the project workspace */
const PROJECT_ROOT = path.join(process.cwd(), '..')

const SITES: Record<string, string> = {
  'opulentbots': path.join(PROJECT_ROOT, 'opulentbots-deploy'),
  'opulentbots-landing': path.join(PROJECT_ROOT, 'zeus', 'opulentbots-landing'),
  'opulentbots-ai': path.join(PROJECT_ROOT, 'zeus', 'opulentbots-ai'),
  'zeus-codegraph': path.join(PROJECT_ROOT, 'projects', 'zeus-codegraph'),
  'skilltree-dashboard': path.join(PROJECT_ROOT, 'skilltree-dashboard'),
  'dashboard': path.join(PROJECT_ROOT, 'dashboard'),
  'gobii-frontend': path.join(PROJECT_ROOT, 'gobii-platform', 'frontend'),
  'mission-control': path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'mission-control'), // actual directory path preserved
  'vapi-dashboard': path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'vapi-dashboard'), // actual directory path preserved
  'insurance-os': path.join(PROJECT_ROOT, 'insurance-os', 'dashboard'),
  'universal-dialer': path.join(PROJECT_ROOT, 'universal-dialer', 'dashboard'),
  'customer-dashboard': path.join(PROJECT_ROOT, 'projects', 'customer-dashboard'),
}

export async function POST(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { siteId, files } = await req.json()

    if (!siteId || !files || typeof files !== 'object') {
      return NextResponse.json({ error: 'siteId and files required' }, { status: 400 })
    }

    const siteDir = SITES[siteId]
    if (!siteDir) {
      return NextResponse.json({ error: `Unknown site: ${siteId}` }, { status: 404 })
    }

    if (!fs.existsSync(siteDir)) {
      return NextResponse.json({ error: `Site directory not found` }, { status: 404 })
    }

    const written: string[] = []

    for (const [filePath, content] of Object.entries(files as Record<string, string>)) {
      // Security: prevent path traversal. Compare with a trailing separator so a
      // sibling dir sharing the prefix (e.g. "<siteDir>-evil") cannot pass the check.
      const base = path.resolve(siteDir)
      const resolved = path.resolve(siteDir, filePath)
      if (resolved !== base && !resolved.startsWith(base + path.sep)) {
        continue // skip any path traversal attempts
      }

      // Ensure parent directory exists
      const dir = path.dirname(resolved)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      fs.writeFileSync(resolved, content, 'utf-8')
      written.push(filePath)
    }

    return NextResponse.json({
      success: true,
      written,
      count: written.length,
      siteDir,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
