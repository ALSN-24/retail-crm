/**
 * app/customers/page.tsx — Customers page (Server Component)
 *
 * Loads all customers and all orders in parallel. Orders are passed to
 * CustomersContent so it can calculate each customer's order count and
 * total spend client-side without additional API calls.
 *
 * Why load all orders here?
 *   The customers view shows per-customer stats (order count, total spent)
 *   and a purchase history modal. Loading all orders once avoids per-customer
 *   API calls when the user opens a history dialog.
 */
import { CrmLayout } from '@/components/crm-layout'
import { CustomersContent } from '@/components/customers-content'
import { getCustomers, getOrders } from '@/lib/mysql/queries'
import { getSession } from '@/lib/auth'

export default async function CustomersPage() {
  const [customers, orders, session] = await Promise.all([
    getCustomers(),
    getOrders(),
    getSession(),
  ])

  return (
    <CrmLayout title="Customers" userEmail={session?.email} userName={session?.name}>
      <CustomersContent initialCustomers={customers} orders={orders} />
    </CrmLayout>
  )
}
