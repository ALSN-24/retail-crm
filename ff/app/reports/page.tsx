/**
 * app/reports/page.tsx — Reports page (Server Component)
 *
 * Loads all data required for analytics in parallel. The reports page is
 * read-only — it performs no mutations, so there are no API route calls
 * from this section.
 *
 * Data loaded:
 *   - getOrders()     Full orders including order_items and products — used
 *                     for revenue charts, order status distribution, and
 *                     top-selling product calculations.
 *   - getProducts()   All products — used for inventory category breakdown.
 *   - getCustomers()  All customers — used for the customer count stat card.
 */
import { CrmLayout } from '@/components/crm-layout'
import { ReportsContent } from '@/components/reports-content'
import { getOrders, getProducts, getCustomers } from '@/lib/mysql/queries'
import { getSession } from '@/lib/auth'

export default async function ReportsPage() {
  const [orders, products, customers, session] = await Promise.all([
    getOrders(),
    getProducts(),
    getCustomers(),
    getSession(),
  ])

  return (
    <CrmLayout title="Reports" userEmail={session?.email} userName={session?.name}>
      <ReportsContent orders={orders} products={products} customers={customers} />
    </CrmLayout>
  )
}
