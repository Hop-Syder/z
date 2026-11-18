import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied

  const [orders, orderItems, productCount, customers, requests, subscribers, activePromos] =
    await Promise.all([
      db.order.findMany({
        select: { total: true, status: true, country: true, city: true, paymentStatus: true, createdAt: true },
      }),
      db.orderItem.findMany({
        select: { name: true, productId: true, quantity: true, unitCustomizationPrice: true, lineTotal: true },
      }),
      db.product.count(),
      db.customer.count(),
      db.customRequest.count({ where: { status: { in: ['nouvelle', 'en_cours', 'devis_envoye'] } } }),
      db.newsletterSubscriber.count(),
      db.promoCode.count({ where: { active: true } }),
    ])

  const validOrders = orders.filter((o) => o.status !== 'annulee')
  const paidOrders = orders.filter((o) => o.paymentStatus === 'confirme' && o.status !== 'annulee')
  const revenue = paidOrders.reduce((a, o) => a + o.total, 0)
  const avgBasket = paidOrders.length ? Math.round(revenue / paidOrders.length) : 0

  const statusCounts: Record<string, number> = {}
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1

  const cancelRate = orders.length
    ? Math.round(((statusCounts['annulee'] || 0) * 100) / orders.length)
    : 0

  // Top produits vendus
  const byProduct: Record<string, { name: string; qty: number; revenue: number; customized: number }> = {}
  for (const item of orderItems) {
    const key = item.productId || item.name
    if (!byProduct[key]) byProduct[key] = { name: item.name, qty: 0, revenue: 0, customized: 0 }
    byProduct[key].qty += item.quantity
    byProduct[key].revenue += item.lineTotal
    if (item.unitCustomizationPrice > 0) byProduct[key].customized += item.quantity
  }
  const topProducts = Object.values(byProduct).sort((a, b) => b.qty - a.qty).slice(0, 6)
  const topCustomized = Object.values(byProduct)
    .filter((p) => p.customized > 0)
    .sort((a, b) => b.customized - a.customized)
    .slice(0, 5)

  // Évolution des ventes sur 6 mois
  const now = new Date()
  const evolution: { month: string; orders: number; revenue: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
    const monthOrders = validOrders.filter((o) => o.createdAt >= start && o.createdAt < end)
    evolution.push({
      month: start.toLocaleDateString('fr-FR', { month: 'short' }),
      orders: monthOrders.length,
      revenue: monthOrders.reduce((a, o) => a + o.total, 0),
    })
  }

  // Répartition géographique
  const geoMap: Record<string, number> = {}
  for (const o of orders) {
    const key = o.city ? `${o.country} — ${o.city}` : o.country
    geoMap[key] = (geoMap[key] || 0) + 1
  }
  const geo = Object.entries(geoMap)
    .map(([place, count]) => ({ place, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  return NextResponse.json({
    revenue,
    orderCount: orders.length,
    avgBasket,
    customerCount: customers,
    pendingRequests: requests,
    subscriberCount: subscribers,
    activePromos,
    statusCounts,
    cancelRate,
    inProduction:
      (statusCounts['fabrication'] || 0) +
      (statusCounts['preparation'] || 0) +
      (statusCounts['controle_qualite'] || 0),
    awaitingPayment: (statusCounts['paiement_attente'] || 0) + (statusCounts['recue'] || 0),
    productCount,
    topProducts,
    topCustomized,
    evolution,
    geo,
  })
}
