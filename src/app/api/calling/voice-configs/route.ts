export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs'
import * as path from 'path'

/**
 * Voice Config API — Serves scripts, personas, and flows from voice-configs/ folder.
 * Used by the OlympusOS dashboard Voice Config page.
 *
 * GET  /api/calling/voice-configs              — List all configs + active selection
 * GET  /api/calling/voice-configs?type=scripts  — List scripts only
 * GET  /api/calling/voice-configs?type=personas — List personas only
 * GET  /api/calling/voice-configs?type=flows    — List flows only
 * GET  /api/calling/voice-configs?id=X&type=Y  — Get specific config
 * PUT  /api/calling/voice-configs              — Update active config
 * POST /api/calling/voice-configs              — Create/update a config file
 * DELETE /api/calling/voice-configs?id=X&type=Y — Delete a config
 */

const VOICE_CONFIGS_DIR = path.resolve(process.cwd(), '..', 'voice-configs')
const SCRIPTS_DIR = path.join(VOICE_CONFIGS_DIR, 'scripts')
const PERSONAS_DIR = path.join(VOICE_CONFIGS_DIR, 'personas')
const FLOWS_DIR = path.join(VOICE_CONFIGS_DIR, 'flows')
const ACTIVE_FILE = path.join(VOICE_CONFIGS_DIR, 'active.json')

function readJson(filepath: string): any {
  try {
    return JSON.parse(fs.readFileSync(filepath, 'utf8'))
  } catch {
    return null
  }
}

function listDir(dir: string): any[] {
  try {
    return fs.readdirSync(dir)
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const data = readJson(path.join(dir, f))
        if (!data) return null
        return {
          id: data.id || f.replace('.json', ''),
          name: data.name || f.replace('.json', ''),
          category: data.category || 'custom',
          description: data.description || '',
          filename: f,
        }
      })
      .filter(Boolean)
  } catch {
    return []
  }
}

function getDir(type: string): string {
  if (type === 'scripts' || type === 'script') return SCRIPTS_DIR
  if (type === 'personas' || type === 'persona') return PERSONAS_DIR
  if (type === 'flows' || type === 'flow') return FLOWS_DIR
  return SCRIPTS_DIR
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    // Get specific config by id + type
    if (id && type) {
      const dir = getDir(type)
      const data = readJson(path.join(dir, `${id}.json`))
      if (!data) {
        return NextResponse.json({ error: 'Config not found' }, { status: 404 })
      }
      return NextResponse.json({ config: data })
    }

    // List configs by type
    if (type) {
      const dir = getDir(type)
      return NextResponse.json({ configs: listDir(dir) })
    }

    // List everything + active config
    const active = readJson(ACTIVE_FILE) || {
      script: 'nepq-challenge',
      persona: 'ashford',
      flow: 'nepq-full',
    }

    return NextResponse.json({
      active,
      scripts: listDir(SCRIPTS_DIR),
      personas: listDir(PERSONAS_DIR),
      flows: listDir(FLOWS_DIR),
    })
  } catch (error) {
    console.error('Failed to get voice configs:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { script, persona, flow } = body

    if (!script && !persona && !flow) {
      return NextResponse.json(
        { error: 'Must provide at least one of: script, persona, flow' },
        { status: 400 },
      )
    }

    // Validate that referenced configs exist
    if (script && !fs.existsSync(path.join(SCRIPTS_DIR, `${script}.json`))) {
      return NextResponse.json({ error: `Script not found: ${script}` }, { status: 404 })
    }
    if (persona && !fs.existsSync(path.join(PERSONAS_DIR, `${persona}.json`))) {
      return NextResponse.json({ error: `Persona not found: ${persona}` }, { status: 404 })
    }
    if (flow && !fs.existsSync(path.join(FLOWS_DIR, `${flow}.json`))) {
      return NextResponse.json({ error: `Flow not found: ${flow}` }, { status: 404 })
    }

    const current = readJson(ACTIVE_FILE) || {}
    const updated = {
      ...current,
      ...(script && { script }),
      ...(persona && { persona }),
      ...(flow && { flow }),
      updatedAt: new Date().toISOString(),
      updatedBy: 'olympusos-dashboard',
    }

    fs.writeFileSync(ACTIVE_FILE, JSON.stringify(updated, null, 2) + '\n')

    return NextResponse.json({ active: updated })
  } catch (error) {
    console.error('Failed to update active config:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, id, data } = body

    if (!type || !id || !data) {
      return NextResponse.json(
        { error: 'Must provide type (script|persona|flow), id, and data' },
        { status: 400 },
      )
    }

    // Sanitize id (alphanumeric + hyphens only)
    const safeId = id.replace(/[^a-zA-Z0-9-]/g, '')
    if (safeId !== id) {
      return NextResponse.json(
        { error: 'ID must contain only alphanumeric characters and hyphens' },
        { status: 400 },
      )
    }

    const dir = getDir(type)
    fs.mkdirSync(dir, { recursive: true })

    data.id = safeId
    const filepath = path.join(dir, `${safeId}.json`)
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2) + '\n')

    return NextResponse.json({ config: data }, { status: 201 })
  } catch (error) {
    console.error('Failed to save voice config:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Must provide type and id query params' },
        { status: 400 },
      )
    }

    const dir = getDir(type)
    const filepath = path.join(dir, `${id}.json`)

    if (!fs.existsSync(filepath)) {
      return NextResponse.json({ error: 'Config not found' }, { status: 404 })
    }

    // Don't allow deleting the active config
    const active = readJson(ACTIVE_FILE) || {}
    const typeKey = type === 'scripts' ? 'script' : type === 'personas' ? 'persona' : 'flow'
    if (active[typeKey] === id) {
      return NextResponse.json(
        { error: 'Cannot delete the currently active config. Switch to a different one first.' },
        { status: 409 },
      )
    }

    fs.unlinkSync(filepath)
    return NextResponse.json({ deleted: true, id, type })
  } catch (error) {
    console.error('Failed to delete voice config:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
