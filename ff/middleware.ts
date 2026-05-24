/**
 * middleware.ts — Edge JWT authentication middleware
 *
 * Runs on EVERY request before any page or API route handler executes.
 * Operates in the Edge Runtime — only edge-compatible imports are allowed
 * (next/server and jose; NOT lib/auth.ts or lib/mysql/* which use Node.js APIs).
 *
 * Route protection rules:
 *   ┌─────────────────────────────┬──────────────────┬────────────────────┐
 *   │ Path pattern                │ Unauthenticated  │ Authenticated      │
 *   ├─────────────────────────────┼──────────────────┼────────────────────┤
 *   │ /api/auth/*, /api/health    │ Pass through     │ Pass through       │
 *   │ /api/* (all others)         │ 401 JSON         │ Pass through       │
 *   │ /, /customers, /inventory,  │ Redirect to      │ Pass through       │
 *   │   /orders, /reports         │ /auth/login      │                    │
 *   │ /auth/login, /auth/sign-up  │ Pass through     │ Redirect to /      │
 *   │ Everything else             │ Pass through     │ Pass through       │
 *   └─────────────────────────────┴──────────────────┴────────────────────┘
 *
 * JWT verification:
 *   Reads the crm_session cookie and calls jwtVerify() from jose.
 *   A missing, expired, or tampered cookie is treated as unauthenticated.
 *   No database query is made — verification is purely cryptographic.
 *
 * The matcher config excludes static assets (_next/static, images, favicon,
 * and common media extensions) so they are served without middleware overhead.
 */
import { NextResponse, type NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const COOKIE_NAME = 'crm_session'

/** Encode JWT_SECRET as bytes for jose. Guaranteed non-null by lib/env.ts. */
function getSecret(): Uint8Array {
  return new TextEncoder().encode(process.env.JWT_SECRET!)
}

/** CRM pages that require an active session. */
const PROTECTED_PAGES = ['/', '/customers', '/inventory', '/orders', '/reports']

/** Auth pages — authenticated users are redirected away from these. */
const AUTH_PAGES = ['/auth/login', '/auth/sign-up']

/** API prefixes that are always public (no session required). */
const PUBLIC_API_PREFIXES = ['/api/auth/', '/api/health']

/**
 * Extracts and verifies the JWT from the request cookie.
 * Returns the decoded payload on success, or null on failure.
 */
async function getAuthenticatedUser(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    return payload
  } catch {
    // Token is expired, malformed, or has an invalid signature.
    return null
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const user = await getAuthenticatedUser(request)

  // ── API routes ─────────────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    // Auth and health routes are always public.
    const isPublicApi = PUBLIC_API_PREFIXES.some(p => pathname.startsWith(p))
    if (isPublicApi) return NextResponse.next()

    // All other API routes return 401 for unauthenticated requests.
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.next()
  }

  // ── Page routes ─────────────────────────────────────────────────────────
  const isProtectedPage = PROTECTED_PAGES.some(
    p => pathname === p || pathname.startsWith(p + '/'),
  )
  const isAuthPage = AUTH_PAGES.some(p => pathname.startsWith(p))

  // Unauthenticated user trying to access a protected page → login.
  if (isProtectedPage && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  // Authenticated user on an auth page → dashboard (already logged in).
  if (isAuthPage && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  // Exclude static file paths from middleware to avoid unnecessary overhead.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
