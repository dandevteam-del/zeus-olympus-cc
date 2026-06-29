import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'node:child_process'
import path from 'node:path'
import { requireSession } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { target, production } = await req.json()
    // SECURITY: project_path was attacker-controllable cwd for arbitrary command
    // execution. Lock to the current working directory only.
    const project_path = process.cwd()

    if (!target || !['vercel', 'cloudflare', 'docker'].includes(target)) {
      return NextResponse.json({ ok: false, error: 'Invalid target. Use: vercel, cloudflare, docker' }, { status: 400 })
    }

    const cwd = project_path || process.cwd()
    let cmd = ''

    switch (target) {
      case 'vercel':
        cmd = production ? 'vercel --prod --yes' : 'vercel --yes'
        break
      case 'cloudflare':
        cmd = 'wrangler deploy'
        break
      case 'docker':
        cmd = 'docker build -t zeus-app .'
        break
    }

    const result = execSync(cmd, { cwd, encoding: 'utf-8', timeout: 180000, env: process.env })
    return NextResponse.json({ ok: true, target, output: result.trim() })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.stderr || e.message }, { status: 500 })
  }
}
