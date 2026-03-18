import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'node:child_process'
import path from 'node:path'

export async function POST(req: NextRequest) {
  try {
    const { target, project_path, production } = await req.json()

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
