import { NextResponse } from 'next/server'
import * as fs from 'fs'
import * as path from 'path'

const WORKFLOWS_DIR = path.join(process.env.HOME || '/root', '.zeus', 'workflows')

function ensureDir() {
  if (!fs.existsSync(WORKFLOWS_DIR)) {
    fs.mkdirSync(WORKFLOWS_DIR, { recursive: true })
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    ensureDir()
    const { id } = await params
    const filePath = path.join(WORKFLOWS_DIR, `${id}.json`)

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 })
    }

    const workflow = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
    return NextResponse.json({ success: true, workflow })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    ensureDir()
    const { id } = await params
    const workflow = await request.json()

    workflow.id = id
    workflow.updatedAt = new Date().toISOString()

    const filePath = path.join(WORKFLOWS_DIR, `${id}.json`)
    fs.writeFileSync(filePath, JSON.stringify(workflow, null, 2))

    return NextResponse.json({ success: true, workflow })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    ensureDir()
    const { id } = await params
    const filePath = path.join(WORKFLOWS_DIR, `${id}.json`)

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
