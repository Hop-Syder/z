import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'clients')) return forbidden()

  const { id } = await ctx.params
  const customer = await db.customer.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      addresses: {
        select: {
          id: true,
          label: true,
          country: true,
          city: true,
          commune: true,
          quarter: true,
          street: true,
          instructions: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      orders: {
        select: { number: true, total: true, status: true, createdAt: true, paymentStatus: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!customer) {
    return NextResponse.json({ error: 'Client introuvable.' }, { status: 404 })
  }

  return NextResponse.json({
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      createdAt: customer.createdAt.toISOString(),
    },
    addresses: customer.addresses,
    orders: customer.orders.map((o) => ({
      number: o.number,
      total: o.total,
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt.toISOString(),
    })),
  })
}
