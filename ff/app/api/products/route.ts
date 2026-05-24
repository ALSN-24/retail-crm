/**
 * app/api/products/route.ts
 *
 * Collection endpoint for inventory products.
 *
 * GET /api/products
 *   Returns all products ordered by created_at DESC.
 *   Query param: ?active=true — returns only status='active' products.
 *   Used by the orders page to populate the product dropdown
 *   (inactive products cannot be added to new orders).
 *
 * POST /api/products
 *   Creates a new product. Validates all required fields.
 *   Body: { name, sku, category, price, stock, low_stock_threshold?, description?, status? }
 *
 * Authentication: required (enforced by middleware.ts).
 */
import { NextRequest, NextResponse } from 'next/server'
import { getProducts, createProduct } from '@/lib/mysql/queries'

export async function GET(request: NextRequest) {
  try {
    // The orders page passes ?active=true to filter out discontinued products.
    const activeOnly = request.nextUrl.searchParams.get('active') === 'true'
    const products = await getProducts(activeOnly)
    return NextResponse.json(products)
  } catch (err) {
    console.error('[GET /api/products]', err)
    return NextResponse.json({ error: 'Failed to fetch products.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, sku, category, price, stock } = body

    // Validate all required fields before the INSERT.
    if (!name?.trim())
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 })
    if (!sku?.trim())
      return NextResponse.json({ error: 'SKU is required.' }, { status: 400 })
    if (!category?.trim())
      return NextResponse.json({ error: 'Category is required.' }, { status: 400 })
    if (typeof price !== 'number' || price < 0)
      return NextResponse.json(
        { error: 'Price must be a non-negative number.' },
        { status: 400 },
      )
    if (typeof stock !== 'number' || stock < 0)
      return NextResponse.json(
        { error: 'Stock must be a non-negative integer.' },
        { status: 400 },
      )

    const product = await createProduct(body)
    return NextResponse.json(product, { status: 201 })
  } catch (err) {
    console.error('[POST /api/products]', err)
    const isDuplicate = err instanceof Error && err.message.includes('Duplicate')
    return NextResponse.json(
      { error: isDuplicate ? 'A product with that SKU already exists.' : 'Failed to create product.' },
      { status: isDuplicate ? 409 : 500 },
    )
  }
}
