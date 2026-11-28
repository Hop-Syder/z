import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'
import { toOrderDTO } from '@/app/api/orders/track/route'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const denied = await requireAdminSection('orders')
  if (denied) return denied
  const sp = req.nextUrl.searchParams
  const status = sp.get('status') || ''
  const q = (sp.get('q') || '').trim()
  const paymentStatus = sp.get('payment') || ''

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (paymentStatus) where.paymentStatus = paymentStatus
  if (q) {
    where.OR = [
      { number: { contains: q, mode: 'insensitive' } },
      { customerName: { contains: q, mode: 'insensitive' } },
      { customerPhone: { contains: q, mode: 'insensitive' } },
      { customerEmail: { contains: q, mode: 'insensitive' } },
    ]
  }

  const orders = await db.order.findMany({
    where,
    include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return NextResponse.json({ orders: orders.map((o) => toOrderDTO(o, { includeInternal: true })) })
}
