import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Let Next.js handle page routes normally
  // Only intercept if needed for auth
  const isLoginPage = request.nextUrl.pathname === '/login'
  const isApiRoute = request.nextUrl.pathname.startsWith('/api/')
  
  // Skip auth check for now (AUTH_DISABLED=true)
  // Allow all routes through
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|scans/).*)',
  ],
}
