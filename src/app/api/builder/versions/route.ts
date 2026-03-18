import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import os from 'os'

/**
 * Version History API — tracks snapshots of generated sites
 * Stores in ~/.zeus/builder-versions/<siteId>/
 */

const VERSIONS_ROOT = path.join(os.homedir(), '.zeus', 'builder-versions')

interface VersionEntry {
  id: string
  timestamp: string
  label: string
  fileCount: number
  files: string[]
}

// GET — list versions for a site, or get a specific version's files
export async function GET(req: NextRequest) {
  const siteId = req.nextUrl.searchParams.get('siteId') || 'scratch'
  const versionId = req.nextUrl.searchParams.get('versionId')

  const siteDir = path.join(VERSIONS_ROOT, siteId)
  if (!fs.existsSync(siteDir)) {
    return NextResponse.json({ versions: [] })
  }

  if (versionId) {
    // Return specific version's files
    const versionDir = path.join(siteDir, versionId)
    if (!fs.existsSync(versionDir)) {
      return NextResponse.json({ error: 'Version not found' }, { status: 404 })
    }

    const metaPath = path.join(versionDir, '_meta.json')
    const meta = fs.existsSync(metaPath)
      ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
      : {}

    const files: Record<string, string> = {}
    for (const f of fs.readdirSync(versionDir)) {
      if (f === '_meta.json') continue
      const fp = path.join(versionDir, f)
      if (fs.statSync(fp).isFile()) {
        files[f] = fs.readFileSync(fp, 'utf-8')
      }
    }

    return NextResponse.json({ version: meta, files })
  }

  // List all versions
  const entries = fs.readdirSync(siteDir)
    .filter(d => {
      const fp = path.join(siteDir, d)
      return fs.statSync(fp).isDirectory() && d !== '_meta.json'
    })
    .map(d => {
      const metaPath = path.join(siteDir, d, '_meta.json')
      if (fs.existsSync(metaPath)) {
        try {
          return JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as VersionEntry
        } catch { /* skip */ }
      }
      return { id: d, timestamp: '', label: d, fileCount: 0, files: [] } as VersionEntry
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))

  return NextResponse.json({ versions: entries })
}

// POST — save a new version snapshot
export async function POST(req: NextRequest) {
  try {
    const { siteId, files, label } = await req.json() as {
      siteId?: string
      files: Record<string, string>
      label?: string
    }

    if (!files || typeof files !== 'object' || Object.keys(files).length === 0) {
      return NextResponse.json({ error: 'files required' }, { status: 400 })
    }

    const resolvedSiteId = siteId || 'scratch'
    const versionId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const versionDir = path.join(VERSIONS_ROOT, resolvedSiteId, versionId)
    fs.mkdirSync(versionDir, { recursive: true })

    // Write each file
    const fileNames: string[] = []
    for (const [filePath, content] of Object.entries(files)) {
      const safeName = filePath.replace(/[/\\]/g, '_') // flatten paths for safety
      fs.writeFileSync(path.join(versionDir, safeName), content, 'utf-8')
      fileNames.push(safeName)
    }

    // Write metadata
    const meta: VersionEntry = {
      id: versionId,
      timestamp: new Date().toISOString(),
      label: label || `Snapshot ${new Date().toLocaleTimeString()}`,
      fileCount: fileNames.length,
      files: fileNames,
    }
    fs.writeFileSync(path.join(versionDir, '_meta.json'), JSON.stringify(meta, null, 2), 'utf-8')

    // Prune old versions (keep last 30)
    const siteDir = path.join(VERSIONS_ROOT, resolvedSiteId)
    const allVersions = fs.readdirSync(siteDir)
      .filter(d => fs.statSync(path.join(siteDir, d)).isDirectory())
      .sort()
    if (allVersions.length > 30) {
      for (const old of allVersions.slice(0, allVersions.length - 30)) {
        fs.rmSync(path.join(siteDir, old), { recursive: true, force: true })
      }
    }

    return NextResponse.json({ success: true, versionId, meta })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
