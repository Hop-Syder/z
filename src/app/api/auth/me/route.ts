import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCustomer } from '@/lib/session-server'
import { parseJson } from '@/lib/session-server'
import { toOrderDTO } from '@/app/api/orders/track/route'

export const dynamic = 'force-dynamic'

export async function GET() {
  const customer = await getCustomer()
  if (!customer) return NextResponse.json({ account: null }, { status: 401 })

  const [orders, addresses, requests] = await Promise.all([
    db.order.findMany({
      where: { customerId: customer.id },
      include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.address.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: 'desc' } }),
    db.customRequest.findMany({ where: { email: customer.email }, orderBy: { createdAt: 'desc' } }),
  ])

  return NextResponse.json({
    account: {
      id: customer.id,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      addresses: addresses.map((a) => ({
        id: a.id, label: a.label, country: a.country, city: a.city,
        commune: a.commune, quarter: a.quarter, street: a.street, instructions: a.instructions,
      })),
    },
    orders: orders.map((o) => toOrderDTO(o)),
    customRequests: requests.map((r) => ({
      id: r.id, name: r.name, phone: r.phone, email: r.email, type: r.type,
      description: r.description, budget: r.budget, dimensions: r.dimensions,
      desiredDate: r.desiredDate, inspiration: r.inspiration,
      attachments: parseJson<string[]>(r.attachments, []),
      status: r.status, quoteMessage: r.quoteMessage, quotePrice: r.quotePrice,
      quoteDays: r.quoteDays, createdAt: r.createdAt.toISOString(),
    })),
  })
}
