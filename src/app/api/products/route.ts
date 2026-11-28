import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { mapProduct } from '@/lib/product-mapper'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const cat = sp.get('cat') || ''
  const q = (sp.get('q') || '').trim()
  const sort = sp.get('sort') || 'popularite'
  const minPrice = Number(sp.get('min') || 0) || 0
  const maxPrice = Number(sp.get('max') || 0) || 0
  const avail = sp.get('avail') || ''
  const customType = sp.get('custom') || ''
  const featured = sp.get('featured') === '1'
  const isNew = sp.get('new') === '1'
  const best = sp.get('best') === '1'
  const page = Math.max(1, Number(sp.get('page') || 1))
  const limit = Math.min(48, Math.max(1, Number(sp.get('limit') || 12)))

  const where: Record<string, unknown> = { active: true }

  if (cat) {
    const category = await db.category.findUnique({ where: { slug: cat } })
    where.categoryId = category?.id ?? 'none'
  }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { shortDescription: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ]
  }
  if (minPrice > 0 || maxPrice > 0) {
    where.basePrice = { ...(minPrice > 0 ? { gte: minPrice } : {}), ...(maxPrice > 0 ? { lte: maxPrice } : {}) }
  }
  if (avail) where.availability = avail
  if (customType === '1') where.customizable = true
  if (customType === '0') where.customizable = false
  if (featured) where.featured = true
  if (isNew) where.isNew = true
  if (best) where.bestSeller = true

  const orderBy: Record<string, 'asc' | 'desc'> =
    sort === 'prix_asc' ? { basePrice: 'asc' }
      : sort === 'prix_desc' ? { basePrice: 'desc' }
        : sort === 'nouveautes' ? { createdAt: 'desc' }
          : { salesCount: 'desc' }

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: [orderBy],
      include: { category: { select: { name: true, slug: true } }, reviews: { where: { approved: true } } },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  return NextResponse.json({
    products: products.map((p) => mapProduct(p, true)),
    total,
    page,
    pages: Math.ceil(total / limit),
  })
}
