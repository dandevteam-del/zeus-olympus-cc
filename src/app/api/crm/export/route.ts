import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/api/crm/export/leads.csv`, {
      signal: AbortSignal.timeout(30000),
    })
    const csv = await res.text()
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="zeus-leads-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
