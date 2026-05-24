/**
 * app/orders/page.tsx — Orders page (Server Component)
 *
 * Loads three datasets in parallel:
 *   - getOrders()          Full orders with customer info and line items.
 *   - getCustomers()       All customers for the "assign customer" dropdown.
 *   - getProducts(true)    Active-only products for the "add item" dropdown.
 *                          Inactive products are excluded so they cannot be
 *                          added to new orders.
 */
import { CrmLayout } from '@/components/crm-layout'
import { OrdersContent } from '@/components/orders-content'
import { getOrders, getCustomers, getProducts } from '@/lib/mysql/queries'
import { getSession } from '@/lib/auth'

export default async function OrdersPage() {
  const [orders, customers, products, session] = await Promise.all([
    getOrders(),
    getCustomers(),
    getProducts(true), // active products only
    getSession(),
  ])

  return (
    <CrmLayout title="Orders" userEmail={session?.email} userName={session?.name}>
      <OrdersContent
        initialOrders={orders}
        customers={customers}
        products={products}
      />
    </CrmLayout>
  )
}
