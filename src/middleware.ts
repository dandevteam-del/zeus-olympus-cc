import { NextResponse } from 'next/server'

// Auth is intentionally disabled for early local testing.
// When you're ready to re-enable sign-in, restore next-auth middleware here.
export function middleware() {
  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/crm/:path*', '/skills/:path*', '/jobs/:path*', '/logs/:path*', '/health/:path*', '/audit/:path*']
}
