import { updateSession } from '@/lib/supabase/middleware'
import { verifyAdminRequest } from '@/lib/admin/session'
import { type NextRequest, NextResponse } from 'next/server'

const PROTECTED_ROUTES = ['/dashboard', '/dashboard/intro', '/dashboard/rules', '/dashboard/coding', '/dashboard/leaderboard', '/dashboard/about']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ── Admin route protection ──────────────────────────────────
  // Protect the dashboard; let the login page and API routes pass freely
  if (pathname === '/masterchef/dashboard') {
    const isAdmin = await verifyAdminRequest(request)
    if (!isAdmin) {
      return NextResponse.redirect(new URL('/masterchef/login', request.url))
    }
    return NextResponse.next()
  }

  // Skip Supabase session handling for all other masterchef and admin API routes
  if (pathname.startsWith('/masterchef') || pathname.startsWith('/api/admin')) {
    return NextResponse.next()
  }

  // ── Supabase session refresh for team-facing routes ─────────
  // This applies to /auth/*, /dashboard/*, and other team routes
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
