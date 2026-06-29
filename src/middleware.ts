import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// Routes that must stay reachable without a session.
const PUBLIC_PATHS = [
  '/login',
  '/api/auth',        // NextAuth sign-in / callbacks
  '/api/health',
]

// Webhook endpoints authenticated by provider signature, not by a user session.
const WEBHOOK_PATHS = [
  '/api/calling/webhooks/',
]

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) return true
  if (WEBHOOK_PATHS.some((p) => pathname.startsWith(p))) return true
  return false
}

// AUTH_DISABLED is honored ONLY for local development (localhost NEXTAUTH_URL).
// In any deployed environment the flag is ignored so a stray env var cannot
// expose production data.
function authDisabledForDev(): boolean {
  if (process.env.NODE_ENV === 'production') return false
  if (process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview') return false
  if (process.env.AUTH_DISABLED !== 'true' && process.env.AUTH_DISABLED !== '1') return false
  const url = process.env.NEXTAUTH_URL || ''
  // Only bypass for an explicit localhost URL — never for an empty/unknown host.
  return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(url)
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isPublic(pathname) || authDisabledForDev()) {
    return NextResponse.next()
  }

  const isApiRoute = pathname.startsWith('/api/')

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  })

  if (!token) {
    if (isApiRoute) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|scans/).*)',
  ],
}
