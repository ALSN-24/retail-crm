/**
 * app/api/orders/route.ts
 *
 * Collection endpoint for orders.
 *
 * GET /api/orders
 *   Returns all orders with their customer and order_items (including product
 *   snapshots) using the fetchOrders() batch helper. Always ordered DESC.
 *
 * POST /api/orders
 *   Creates a new order and all its line items atomically in a single
 *   database transaction. If any item INSERT fails, the order row is
 *   rolled back automatically by withTransaction().
 *
 *   Body: {
 *     customer_id?: string | null   — null for walk-in / guest orders
 *     total: number                 — pre-calculated by the client
 *     status?: OrderStatus          — defaults to 'pending'
 *     items: Array<{
 *       product_id: string
 *       quantity: number
 *       price: number               — snapshot of price at time of order
 *     }>
 *   }
 *
 * Authentication: required (enforced by middleware.ts).
 */
import { NextRequest, NextResponse } from 'next/server'
import { getOrders, createOrder } from '@/lib/mysql/queries'

export async function GET() {
  try {
    const orders = await getOrders()
    return NextResponse.json(orders)
  } catch (err) {
    console.error('[GET /api/orders]', err)
    return NextResponse.json({ error: 'Failed to fetch orders.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { items } = body

    // Reject empty orders early — the DB would accept them but they make no
    // business sense and would break the order total calculation.
    if (!Array.isArray(items) || items.length === 0)
      return NextResponse.json(
        { error: 'Order must contain at least one item.' },
        { status: 400 },
      )

    // createOrder() wraps all INSERTs in withTransaction() — if any item
    // fails, the parent order row is rolled back automatically.
    const order = await createOrder(body)
    return NextResponse.json(order, { status: 201 })
  } catch (err) {
    console.error('[POST /api/orders]', err)
    return NextResponse.json({ error: 'Failed to create order.' }, { status: 500 })
  }
}
