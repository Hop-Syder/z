import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { parseJson } from '@/lib/session-server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied

  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') || '').trim()
  if (q.length < 2) {
    return NextResponse.json({ products: [], orders: [], clients: [] })
  }

  const result: {
    products: { id: string; name: string; slug: string; image: string; price: number }[]
    orders: { id: string; number: string; customerName: string; total: number; status: string }[]
    clients: { id: string; name: string; email: string }[]
  } = { products: [], orders: [], clients: [] }

  const jobs: Promise<void>[] = []

  // Produits (rôles catalogue et super_admin)
  if (can(account.role, 'products')) {
    jobs.push(
      db.product
        .findMany({
          where: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] },
          select: { id: true, name: true, slug: true, images: true, basePrice: true },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        })
        .then((rows) => {
          result.products = rows.map((p) => ({
            id: p.id,
            name: p.name,
            slug: p.slug,
            image: parseJson<string[]>(p.images, [])[0] || '',
            price: p.basePrice,
          }))
        })
    )
  }

  // Commandes (rôles commandes, production et super_admin)
  if (can(account.role, 'orders')) {
    jobs.push(
      db.order
        .findMany({
          where: { OR: [{ number: { contains: q, mode: 'insensitive' } }, { customerName: { contains: q, mode: 'insensitive' } }] },
          select: { id: true, number: true, customerName: true, total: true, status: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
        })
        .then((rows) => {
          result.orders = rows
        })
    )
    jobs.push(
      db.customer
        .findMany({
          where: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] },
          select: { id: true, name: true, email: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
        })
        .then((rows) => {
          result.clients = rows
        })
    )
  }

  await Promise.all(jobs)
  return NextResponse.json(result)
}
