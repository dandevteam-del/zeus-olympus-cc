import { NextRequest, NextResponse } from 'next/server'
import { runTradingFloorAction } from '@/lib/trading-floor/status'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const actionId = typeof body?.actionId === 'string' ? body.actionId : ''
  const result = await runTradingFloorAction(actionId)
  return NextResponse.json(result, { status: result.ok ? 200 : 400 })
}
