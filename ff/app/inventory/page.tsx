/**
 * app/inventory/page.tsx — Inventory page (Server Component)
 *
 * Loads all products (active and inactive) for the inventory management view.
 * Products are passed as initial state to InventoryContent, which manages
 * further mutations (add / edit / delete) client-side via the API.
 */
import { CrmLayout } from '@/components/crm-layout'
import { InventoryContent } from '@/components/inventory-content'
import { getProducts } from '@/lib/mysql/queries'
import { getSession } from '@/lib/auth'

export default async function InventoryPage() {
  const [products, session] = await Promise.all([getProducts(), getSession()])

  return (
    <CrmLayout title="Inventory" userEmail={session?.email} userName={session?.name}>
      <InventoryContent initialProducts={products} />
    </CrmLayout>
  )
}
