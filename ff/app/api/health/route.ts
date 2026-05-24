import { NextResponse } from 'next/server'
import pool from '@/lib/mysql/db'

/**
 * GET /api/health
 *
 * Returns 200 if the database is reachable and required env vars are set.
 * Returns 503 if not. Useful for container health checks and deployment verification.
 */
export async function GET() {
  const checks: Record<string, boolean> = {
    db: false,
    jwt_secret: !!process.env.JWT_SECRET,
    mysql_host: !!process.env.MYSQL_HOST,
  }

  try {
    const conn = await pool.getConnection()
    await conn.ping()
    conn.release()
    checks.db = true
  } catch {
    checks.db = false
  }

  const healthy = Object.values(checks).every(Boolean)

  return NextResponse.json(
    { status: healthy ? 'ok' : 'degraded', checks },
    { status: healthy ? 200 : 503 },
  )
}
