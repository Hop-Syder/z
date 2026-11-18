import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'

/** Sauvegarde complète de la base au format JSON (téléchargement). */
export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const [
    categories,
    products,
    reviews,
    testimonials,
    promoCodes,
    shippingRates,
    customers,
    addresses,
    adminUsers,
    orders,
    orderItems,
    orderEvents,
    customRequests,
    newsletterSubscribers,
    settings,
    media,
    pages,
    auditLogs,
    sessions,
  ] = await Promise.all([
    db.category.findMany(),
    db.product.findMany(),
    db.review.findMany(),
    db.testimonial.findMany(),
    db.promoCode.findMany(),
    db.shippingRate.findMany(),
    db.customer.findMany(),
    db.address.findMany(),
    db.adminUser.findMany({ select: { id: true, username: true, name: true, role: true, createdAt: true } }),
    db.order.findMany(),
    db.orderItem.findMany(),
    db.orderEvent.findMany(),
    db.customRequest.findMany(),
    db.newsletterSubscriber.findMany(),
    db.setting.findMany(),
    db.media.findMany(),
    db.page.findMany(),
    db.auditLog.findMany(),
    db.session.findMany({ select: { id: true, role: true, customerId: true, adminUserId: true, expiresAt: true, createdAt: true } }),
  ])

  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    tables: {
      categories,
      products,
      reviews,
      testimonials,
      promoCodes,
      shippingRates,
      customers: customers.map((c) => ({ ...c, passwordHash: '' })),
      addresses,
      adminUsers,
      orders,
      orderItems,
      orderEvents,
      customRequests,
      newsletterSubscribers,
      settings,
      media,
      pages,
      auditLogs,
      sessions,
    },
  }

  await logAudit(account.username, 'backup_download', 'database', `${products.length} produits, ${orders.length} commandes`)

  const date = new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="alixco-backup-${y}-${m}-${d}.json"`,
    },
  })
}
