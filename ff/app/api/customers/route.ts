/**
 * app/api/customers/route.ts
 *
 * Collection endpoint for customers.
 *
 * GET /api/customers
 *   Returns all customers ordered by created_at DESC.
 *   No query parameters supported.
 *
 * POST /api/customers
 *   Creates a new customer. Validates required fields before hitting the DB.
 *   Body: { name, email, phone?, address? }
 *
 * Authentication: required (enforced by middleware.ts).
 */
import { NextRequest, NextResponse } from 'next/server'
import { getCustomers, createCustomer } from '@/lib/mysql/queries'

export async function GET() {
  try {
    const customers = await getCustomers()
    return NextResponse.json(customers)
  } catch (err) {
    console.error('[GET /api/customers]', err)
    return NextResponse.json({ error: 'Failed to fetch customers.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email } = body

    // Validate required fields before attempting the INSERT so we can return
    // a specific 400 rather than letting MySQL throw a NOT NULL violation.
    if (!name?.trim())
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 })
    if (!email?.trim())
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })

    const customer = await createCustomer(body)
    return NextResponse.json(customer, { status: 201 })
  } catch (err) {
    console.error('[POST /api/customers]', err)
    // Translate MySQL duplicate-entry error into a user-readable message.
    // The raw error message is never sent to the client.
    const isDuplicate = err instanceof Error && err.message.includes('Duplicate')
    return NextResponse.json(
      { error: isDuplicate ? 'A customer with that email already exists.' : 'Failed to create customer.' },
      { status: isDuplicate ? 409 : 500 },
    )
  }
}
