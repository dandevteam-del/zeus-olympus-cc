import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requireSession } from '@/lib/auth'

/** Root of the project workspace */
const PROJECT_ROOT = path.join(process.cwd(), '..')

/** Known local sites that can be loaded into the builder */
const SITES: Record<string, { dir: string; name: string; vercelProject?: string }> = {
  'opulentbots': {
    dir: path.join(PROJECT_ROOT, 'opulentbots-deploy'),
    name: 'OpulentBots — opulentbots.com',
    vercelProject: 'opulentbots-deploy',
  },
  'opulentbots-landing': {
    dir: path.join(PROJECT_ROOT, 'zeus', 'opulentbots-landing'),
    name: 'OpulentBots Landing (Zeus)',
  },
  'opulentbots-ai': {
    dir: path.join(PROJECT_ROOT, 'zeus', 'opulentbots-ai'),
    name: 'OpulentBots AI App (Next.js)',
  },
  'zeus-codegraph': {
    dir: path.join(PROJECT_ROOT, 'projects', 'zeus-codegraph'),
    name: 'Zeus Code Graph Visualizer',
  },
  'skilltree-dashboard': {
    dir: path.join(PROJECT_ROOT, 'skilltree-dashboard'),
    name: 'Skill Tree Dashboard',
  },
  'dashboard': {
    dir: path.join(PROJECT_ROOT, 'dashboard'),
    name: 'Main Dashboard',
  },
  'gobii-frontend': {
    dir: path.join(PROJECT_ROOT, 'gobii-platform', 'frontend'),
    name: 'GoBii Platform Frontend',
  },
  'mission-control': {
    dir: path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'mission-control'), // actual directory path preserved
    name: 'Mission Control Dashboard',
  },
  'vapi-dashboard': {
    dir: path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'vapi-dashboard'), // actual directory path preserved
    name: 'VAPI Dashboard',
  },
  'insurance-os': {
    dir: path.join(PROJECT_ROOT, 'insurance-os', 'dashboard'),
    name: 'Insurance OS Dashboard',
  },
  'universal-dialer': {
    dir: path.join(PROJECT_ROOT, 'universal-dialer', 'dashboard'),
    name: 'Universal Dialer Dashboard',
  },
  'customer-dashboard': {
    dir: path.join(PROJECT_ROOT, 'projects', 'customer-dashboard'),
    name: 'Customer Dashboard',
  },
}

const ALLOWED_EXTENSIONS = ['.html', '.css', '.js', '.json', '.svg', '.txt', '.md', '.ts', '.tsx']
const MAX_FILE_SIZE = 500_000 // 500KB per file

export async function GET(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  const siteId = req.nextUrl.searchParams.get('site')

  // List available sites
  if (!siteId) {
    const sites = Object.entries(SITES).map(([id, s]) => ({
      id,
      name: s.name,
      vercelProject: s.vercelProject,
    }))
    return NextResponse.json({ sites })
  }

  // Load specific site
  const site = SITES[siteId]
  if (!site) {
    return NextResponse.json({ error: `Unknown site: ${siteId}` }, { status: 404 })
  }

  if (!fs.existsSync(site.dir)) {
    return NextResponse.json({ error: `Site directory not found: ${site.dir}` }, { status: 404 })
  }

  const files: Record<string, string> = {}
  loadDir(site.dir, site.dir, files)

  return NextResponse.json({
    id: siteId,
    name: site.name,
    vercelProject: site.vercelProject,
    files,
    fileCount: Object.keys(files).length,
  })
}

function loadDir(baseDir: string, currentDir: string, files: Record<string, string>) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true })

  for (const entry of entries) {
    // Skip irrelevant dirs
    if (entry.isDirectory()) {
      if (['node_modules', '.git', '.vercel', '.next', 'dist'].includes(entry.name)) continue
      loadDir(baseDir, path.join(currentDir, entry.name), files)
      continue
    }

    const ext = path.extname(entry.name).toLowerCase()
    if (!ALLOWED_EXTENSIONS.includes(ext)) continue

    const fullPath = path.join(currentDir, entry.name)
    const stat = fs.statSync(fullPath)
    if (stat.size > MAX_FILE_SIZE) continue

    const relativePath = path.relative(baseDir, fullPath)
    files[relativePath] = fs.readFileSync(fullPath, 'utf-8')
  }
}
