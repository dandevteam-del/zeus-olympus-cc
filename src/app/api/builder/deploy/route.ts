import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'child_process'
import path from 'path'
import fs from 'fs'
import { requireSession } from '@/lib/auth'

const PROJECT_ROOT = path.join(process.cwd(), '..')

const SITES: Record<string, string> = {
  'opulentbots': path.join(PROJECT_ROOT, 'opulentbots-deploy'),
  'opulentbots-landing': path.join(PROJECT_ROOT, 'zeus', 'opulentbots-landing'),
  'opulentbots-ai': path.join(PROJECT_ROOT, 'zeus', 'opulentbots-ai'),
  'zeus-codegraph': path.join(PROJECT_ROOT, 'projects', 'zeus-codegraph'),
  'skilltree-dashboard': path.join(PROJECT_ROOT, 'skilltree-dashboard'),
  'dashboard': path.join(PROJECT_ROOT, 'dashboard'),
  'gobii-frontend': path.join(PROJECT_ROOT, 'gobii-platform', 'frontend'),
  'mission-control': path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'mission-control'),
  'vapi-dashboard': path.join(PROJECT_ROOT, 'clawd-bot-2-0', 'vapi-dashboard'),
  'insurance-os': path.join(PROJECT_ROOT, 'insurance-os', 'dashboard'),
  'universal-dialer': path.join(PROJECT_ROOT, 'universal-dialer', 'dashboard'),
  'customer-dashboard': path.join(PROJECT_ROOT, 'projects', 'customer-dashboard'),
}

export async function POST(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { siteId, production } = await req.json()

    if (!siteId) {
      return NextResponse.json({ error: 'siteId required' }, { status: 400 })
    }

    const siteDir = SITES[siteId]
    if (!siteDir) {
      return NextResponse.json({ error: `Unknown site: ${siteId}` }, { status: 404 })
    }

    if (!fs.existsSync(siteDir)) {
      return NextResponse.json({ error: 'Site directory not found' }, { status: 404 })
    }

    // Build vercel deploy command
    const prodFlag = production ? ' --prod' : ''
    const token = process.env.VERCEL_TOKEN ? ` --token ${process.env.VERCEL_TOKEN}` : ''
    const cmd = `cd "${siteDir}" && vercel deploy${prodFlag} --yes${token} 2>&1`

    const output = execSync(cmd, {
      timeout: 120000,
      encoding: 'utf-8',
      env: { ...process.env, PATH: process.env.PATH }
    })

    // Extract deployment URL from output
    const urlMatch = output.match(/https:\/\/[^\s]+\.vercel\.app/)
    const deployUrl = urlMatch ? urlMatch[0] : null

    return NextResponse.json({
      success: true,
      siteId,
      production: !!production,
      deployUrl,
      output: output.trim(),
    })
  } catch (err: any) {
    const output = err.stdout?.toString() || err.stderr?.toString() || err.message
    return NextResponse.json({ error: 'Deploy failed', details: output }, { status: 500 })
  }
}
