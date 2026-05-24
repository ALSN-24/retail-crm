/**
 * app/api/auth/login/route.ts
 *
 * Authenticates an existing user with email and password.
 *
 * Flow:
 *   1. Validate that email and password are present in the request body.
 *   2. Call signIn(), which:
 *        a. Looks up the user by email (getUserByEmail).
 *        b. Verifies the password with bcrypt.compare().
 *        c. Signs a JWT and sets the crm_session HttpOnly cookie.
 *   3. Return the sanitised user object (no password_hash).
 *
 * This route is PUBLIC — it is listed in PUBLIC_API_PREFIXES in middleware.ts
 * and therefore does not require an existing session to call.
 *
 * Responses:
 *   200  { user: AuthUser }          — login successful, cookie set
 *   400  { error: string }           — missing fields
 *   401  { error: string }           — invalid credentials
 */
import { NextRequest, NextResponse } from 'next/server'
import { signIn } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    // Both fields are required — return 400 rather than letting the DB
    // query run with an empty string.
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 },
      )
    }

    // signIn() handles bcrypt verification and cookie creation.
    // It throws a generic "Invalid email or password." message for both
    // "user not found" and "wrong password" — avoids user enumeration.
    const user = await signIn(email, password)
    return NextResponse.json({ user })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed.'
    return NextResponse.json({ error: message }, { status: 401 })
  }
}
