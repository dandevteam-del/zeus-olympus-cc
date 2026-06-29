import type { NextAuthOptions } from 'next-auth'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/prisma'
import { env } from '@/lib/env'

export const authOptions: NextAuthOptions = {
  secret: env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt' },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim()
        const password = credentials?.password ?? ''
        if (!email || !password) return null

        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null
        const ok = await bcrypt.compare(password, user.passwordHash)
        if (!ok) return null

        return { id: user.id, email: user.email, role: user.role } as any
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = (user as any).id
        ;(token as any).role = (user as any).role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        ;(session.user as any).id = token.sub
        ;(session.user as any).role = (token as any).role
      }
      return session
    }
  },
  pages: { signIn: '/login' }
}

export function requireAdmin(role: unknown) {
  return role === 'ADMIN'
}

export interface SessionUser {
  id: string
  email: string
  role: string
}

/**
 * Server-side auth guard for API routes.
 * Returns the authenticated user, or a NextResponse (401/403) to return early.
 *
 * Usage at the top of a route handler:
 *   const auth = await requireSession()
 *   if (auth instanceof NextResponse) return auth
 *   // ...use auth.user
 *
 * Honors AUTH_DISABLED for local dev ONLY when NEXTAUTH_URL points at localhost.
 * AUTH_DISABLED is ignored in any non-localhost (i.e. deployed) environment so an
 * accidental env flag can never expose production data.
 */
export async function requireSession(opts?: { admin?: boolean }):
  Promise<{ user: SessionUser } | NextResponse> {
  const isDeployed =
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.VERCEL_ENV === 'preview'
  const isLocal = !!env.NEXTAUTH_URL && /^https?:\/\/(localhost|127\.0\.0\.1)/.test(env.NEXTAUTH_URL)
  if (env.AUTH_DISABLED && isLocal && !isDeployed) {
    return { user: { id: 'local-dev', email: 'local@dev', role: 'ADMIN' } }
  }

  const session = await getServerSession(authOptions)
  const user = session?.user as Partial<SessionUser> | undefined
  if (!user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (opts?.admin && !requireAdmin(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return { user: { id: user.id, email: user.email ?? '', role: user.role ?? 'USER' } }
}
