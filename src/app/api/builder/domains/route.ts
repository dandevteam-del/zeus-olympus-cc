import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'child_process'

export async function GET(req: NextRequest) {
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
  try {
    const { domain, projectName } = await req.json()

    if (!domain) {
      return NextResponse.json({ error: 'domain required' }, { status: 400 })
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
  try {
    const { domain } = await req.json()

    if (!domain) {
      return NextResponse.json({ error: 'domain required' }, { status: 400 })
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
