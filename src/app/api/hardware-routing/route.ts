import { NextRequest, NextResponse } from 'next/server'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const CONFIG_PATH = path.join(os.homedir(), '.zeus', 'zeus.config.json')
const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
    const routing = config.hardwareRouting || {
      phase1_tierBased: false,
      phase2_dynamicLoad: false,
      phase3_gpuAware: false,
      phase4_predictive: false,
    }

    // Try to fetch live stats from Zeus engine
    let liveStats = null
    try {
      const res = await fetch(`${ZEUS_URL}/hardware-routing/stats`, { signal: AbortSignal.timeout(3000) })
      if (res.ok) liveStats = await res.json()
    } catch {
      // Zeus not running or endpoint not available
    }

    return NextResponse.json({ ok: true, config: routing, liveStats })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const updates = await req.json()
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8')
    const config = JSON.parse(raw)

    config.hardwareRouting = {
      ...(config.hardwareRouting || {}),
      ...updates,
    }

    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
    return NextResponse.json({ ok: true, config: config.hardwareRouting })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
