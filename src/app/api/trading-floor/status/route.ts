import { NextResponse } from 'next/server'
import { getTradingFloorStatus } from '@/lib/trading-floor/status'

export const dynamic = 'force-dynamic'

export async function GET() {
  const status = await getTradingFloorStatus()
  return NextResponse.json(status)
}
