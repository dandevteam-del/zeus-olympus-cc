import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const CONFIG_PATH = path.join(os.homedir(), '.zeus', 'zeus.config.json')

export async function GET() {
  try {
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
    return NextResponse.json({
      ok: true,
      settings: {
        personality: config.personality || {},
        skills: config.skills || {},
        budget: config.budget || {},
        platform_limits: config.platform_limits || {},
        server: config.server || {},
      }
    })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const updates = await req.json()
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))

    // Deep merge specific sections
    for (const key of ['personality', 'skills', 'budget', 'platform_limits', 'server']) {
      if (updates[key]) {
        config[key] = { ...(config[key] || {}), ...updates[key] }
      }
    }

    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
    return NextResponse.json({ ok: true, settings: updates })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
