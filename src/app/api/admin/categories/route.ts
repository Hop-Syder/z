import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export async function GET() {
  const denied = await requireAdminSection('categories')
  if (denied) return denied
  const categories = await db.category.findMany({
    orderBy: { order: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  return NextResponse.json({
    categories: categories.map((c) => ({
      id: c.id, name: c.name, slug: c.slug, description: c.description,
      image: c.image, order: c.order, active: c.active, productCount: c._count.products,
    })),
  })
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminSection('categories')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body?.name) return NextResponse.json({ error: 'Nom requis.' }, { status: 400 })
  let slug = slugify(body.slug || body.name)
  const existing = await db.category.findUnique({ where: { slug } })
  if (existing) slug = `${slug}-${Date.now().toString(36).slice(-4)}`
  const category = await db.category.create({
    data: {
      name: body.name, slug, description: body.description || '',
      image: body.image || '', order: Number(body.order) || 99, active: body.active !== false,
    },
  })
  return NextResponse.json({ ok: true, id: category.id })
}
