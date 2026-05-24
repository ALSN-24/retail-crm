/**
 * app/api/auth/register/route.ts
 *
 * Creates a new user account and immediately signs them in.
 *
 * Flow:
 *   1. Validate required fields and password minimum length.
 *   2. Call createUser(), which hashes the password with bcrypt (cost 12)
 *      and INSERTs the user row. Throws on duplicate email.
 *   3. Call createSession() to sign a JWT and set the crm_session cookie.
 *   4. Return the new user object with HTTP 201.
 *
 * This route is PUBLIC — listed in PUBLIC_API_PREFIXES in middleware.ts.
 *
 * Validation rules:
 *   - email: required
 *   - password: required, minimum 8 characters
 *   - name: optional
 *
 * Responses:
 *   201  { user: AuthUser }   — account created, cookie set
 *   400  { error: string }    — validation failure or duplicate email
 */
import { NextRequest, NextResponse } from 'next/server'
import { createUser, createSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 },
      )
    }

    // Enforce minimum password length before the bcrypt hash (which is
    // deliberately slow at cost factor 12 — avoid wasting compute on
    // obviously invalid inputs).
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 },
      )
    }

    const user = await createUser(email, password, name)

    // Sign in immediately after registration — no separate login step needed.
    await createSession(user)

    return NextResponse.json({ user }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
