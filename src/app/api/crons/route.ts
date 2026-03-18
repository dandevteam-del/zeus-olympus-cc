import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export const runtime = 'nodejs'

const ZEUS_ROOT = process.env.ZEUS_ROOT || path.join(process.env.HOME || '', 'clawd/zeus')
const ZEUS_HOME = process.env.ZEUS_HOME || path.join(process.env.HOME || '', '.zeus')

function safeReadJSON(filePath: string): any {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
  } catch {
    return null
  }
}

function safeReadText(filePath: string, tailLines = 50): string {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.trim().split('\n')
    return lines.slice(-tailLines).join('\n')
  } catch {
    return ''
  }
}

function getFileMtime(filePath: string): string | null {
  try {
    return fs.statSync(filePath).mtime.toISOString()
  } catch {
    return null
  }
}

function getFileSize(filePath: string): number {
  try {
    return fs.statSync(filePath).size
  } catch {
    return 0
  }
}

export async function GET() {
  // 1. Cron jobs from config
  const cronConfigPath = path.join(ZEUS_ROOT, 'config/cron-jobs.json')
  const cronConfig = safeReadJSON(cronConfigPath)

  const crons = Array.isArray(cronConfig)
    ? cronConfig
    : cronConfig?.jobs || Object.values(cronConfig || {}).filter((v: any) => v?.id)

  // 2. Research department logs
  const researchDir = path.join(ZEUS_HOME, 'research')
  const logDir = path.join(ZEUS_HOME, 'logs')

  const departments = ['cfa', 'cfo', 'cto', 'cyber-security', 'marketing', 'sales', 'tech', 'cpa', 'ceo', 'coo', 'customer-service', 'hr', 'legal-council']
  const research: any[] = []

  for (const dept of departments) {
    const deptDir = path.join(researchDir, dept)
    const logFile = path.join(logDir, `${dept}-research.log`)

    // Find latest research file
    let latestReport: string | null = null
    let latestGaps: any = null
    try {
      const files = fs.readdirSync(deptDir).filter(f => f.endsWith('.md')).sort().reverse()
      if (files.length > 0) {
        latestReport = fs.readFileSync(path.join(deptDir, files[0]), 'utf-8')
      }
      const gapFiles = fs.readdirSync(deptDir).filter(f => f.includes('gaps') && f.endsWith('.json')).sort().reverse()
      if (gapFiles.length > 0) {
        latestGaps = safeReadJSON(path.join(deptDir, gapFiles[0]))
      }
    } catch { /* dir may not exist */ }

    const logMtime = getFileMtime(logFile)
    const logSize = getFileSize(logFile)
    const logTail = safeReadText(logFile, 20)

    research.push({
      department: dept,
      log_updated: logMtime,
      log_size_kb: Math.round(logSize / 1024),
      log_tail: logTail,
      has_report: !!latestReport,
      report_preview: latestReport ? latestReport.slice(0, 2000) : null,
      gaps: latestGaps,
    })
  }

  // 3. Learnings
  const learningsDir = path.join(ZEUS_HOME, 'learnings')
  let learningsSummary: any = null
  let recentLearnings: string[] = []
  try {
    const reportDir = path.join(learningsDir, 'reports')
    const reports = fs.readdirSync(reportDir).filter(f => f.endsWith('.json')).sort().reverse()
    if (reports.length > 0) {
      learningsSummary = safeReadJSON(path.join(reportDir, reports[0]))
      learningsSummary._file = reports[0]
    }
  } catch { /* ok */ }
  try {
    const today = new Date().toISOString().slice(0, 10)
    const learningsFile = path.join(learningsDir, `learnings-${today}.jsonl`)
    const content = fs.readFileSync(learningsFile, 'utf-8').trim()
    const lines = content.split('\n').slice(-10)
    recentLearnings = lines.map(l => { try { return JSON.parse(l) } catch { return l } })
  } catch { /* ok */ }

  // 4. Research state
  const researchState = safeReadJSON(path.join(researchDir, 'state.json'))

  // 5. Morning report
  const today = new Date().toISOString().slice(0, 10)
  const morningReport = safeReadText(path.join(researchDir, `${today}-morning-report.txt`), 100)

  // 6. Industry domination state
  const dominationState = safeReadJSON(path.join(researchDir, 'industry-domination', 'state.json'))

  return NextResponse.json({
    crons: crons || [],
    research,
    learnings: {
      latest_summary: learningsSummary,
      recent: recentLearnings,
    },
    research_state: researchState,
    domination_state: dominationState,
    morning_report: morningReport || null,
    timestamp: new Date().toISOString(),
  })
}
