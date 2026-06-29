import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'child_process'
import { requireSession } from '@/lib/auth'

// Strict allowlist: RFC-1035 hostnames only. Blocks shell metacharacters that
// would otherwise enable command injection via execSync string interpolation.
const DOMAIN_RE = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
function validDomain(d: unknown): d is string {
  return typeof d === 'string' && DOMAIN_RE.test(d)
}

export async function GET(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { searchParams } = new URL(req.url)
    const projectName = searchParams.get('project') || undefined

    // List all domains or domains for a specific project
    let cmd = 'vercel domains ls --json 2>&1'
    if (projectName) {
      cmd = `vercel domains ls --json 2>&1`
    }

    const output = execSync(cmd, {
      timeout: 30000,
      encoding: 'utf-8',
      env: { ...process.env, PATH: process.env.PATH }
    })

    let domains: any[] = []
    try {
      const parsed = JSON.parse(output)
      domains = Array.isArray(parsed) ? parsed : parsed.domains || []
    } catch {
      // vercel domains ls might not output pure JSON, parse lines
      domains = output.trim().split('\n')
        .filter(line => line.includes('.'))
        .map(line => {
          const parts = line.trim().split(/\s+/)
          return { domain: parts[0], status: parts[1] || 'unknown' }
        })
    }

    return NextResponse.json({ domains })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { domain, projectName } = await req.json()

    if (!validDomain(domain)) {
      return NextResponse.json({ error: 'valid domain required' }, { status: 400 })
    }
    if (projectName !== undefined && !/^[a-z0-9-]{1,100}$/i.test(projectName)) {
      return NextResponse.json({ error: 'invalid projectName' }, { status: 400 })
    }

    // Add domain to project
    let cmd = `vercel domains add ${domain}`
    if (projectName) {
      cmd += ` ${projectName}`
    }
    cmd += ' 2>&1'

    const output = execSync(cmd, {
      timeout: 30000,
      encoding: 'utf-8',
      env: { ...process.env, PATH: process.env.PATH }
    })

    return NextResponse.json({
      success: true,
      domain,
      projectName,
      output: output.trim(),
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireSession({ admin: true })
  if (auth instanceof NextResponse) return auth
  try {
    const { domain } = await req.json()

    if (!validDomain(domain)) {
      return NextResponse.json({ error: 'valid domain required' }, { status: 400 })
    }

    const output = execSync(`vercel domains rm ${domain} --yes 2>&1`, {
      timeout: 30000,
      encoding: 'utf-8',
      env: { ...process.env, PATH: process.env.PATH }
    })

    return NextResponse.json({ success: true, domain, output: output.trim() })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
