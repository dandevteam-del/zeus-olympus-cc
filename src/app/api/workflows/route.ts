import { NextResponse } from 'next/server'
import * as fs from 'fs'
import * as path from 'path'

const WORKFLOWS_DIR = path.join(process.env.HOME || '/root', '.zeus', 'workflows')

function ensureDir() {
  if (!fs.existsSync(WORKFLOWS_DIR)) {
    fs.mkdirSync(WORKFLOWS_DIR, { recursive: true })
  }
}

export async function GET() {
  try {
    ensureDir()
    const files = fs.readdirSync(WORKFLOWS_DIR).filter(f => f.endsWith('.json'))
    const workflows = files.map(f => {
      try {
        return JSON.parse(fs.readFileSync(path.join(WORKFLOWS_DIR, f), 'utf-8'))
      } catch {
        return null
      }
    }).filter(Boolean)

    return NextResponse.json({ success: true, workflows })
  } catch (e) {
    return NextResponse.json({ success: true, workflows: [] })
  }
}

export async function POST(request: Request) {
  try {
    ensureDir()
    const workflow = await request.json()

    if (!workflow.id) {
      workflow.id = `wf-${Date.now()}`
    }
    if (!workflow.createdAt) {
      workflow.createdAt = new Date().toISOString()
    }
    workflow.updatedAt = new Date().toISOString()

    const filePath = path.join(WORKFLOWS_DIR, `${workflow.id}.json`)
    fs.writeFileSync(filePath, JSON.stringify(workflow, null, 2))

    return NextResponse.json({ success: true, workflow })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
