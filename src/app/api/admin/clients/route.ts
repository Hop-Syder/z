import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'

export const dynamic = 'force-dynamic'

const PAGE_SIZE_DEFAULT = 20

export async function GET(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'clients')) return forbidden()

  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') || '').trim()
  const page = Math.max(1, Number(searchParams.get('page') || 1) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') || PAGE_SIZE_DEFAULT) || PAGE_SIZE_DEFAULT))

  const where = q
    ? {
      OR: [
        { name: { contains: q, mode: 'insensitive' as const } },
        { email: { contains: q, mode: 'insensitive' as const } },
        { phone: { contains: q, mode: 'insensitive' as const } },
      ],
    }
    : {}

  const [total, customers] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      select: { id: true, name: true, email: true, phone: true, createdAt: true, orders: { select: { total: true, status: true, createdAt: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const clients = customers.map((c) => {
    const valid = c.orders.filter((o) => o.status !== 'annulee')
    const ordersCount = valid.length
    const totalSpent = valid.reduce((a, o) => a + o.total, 0)
    const lastOrderAt = valid.reduce<string>((latest, o) => {
      const iso = o.createdAt.toISOString()
      return iso > latest ? iso : latest
    }, '')
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      createdAt: c.createdAt.toISOString(),
      ordersCount,
      totalSpent,
      lastOrderAt: lastOrderAt || null,
    }
  })

  return NextResponse.json({
    clients,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  })
}
