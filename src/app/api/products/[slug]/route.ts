import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { mapProduct } from '@/lib/product-mapper'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const product = await db.product.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true } },
      reviews: { where: { approved: true }, orderBy: { createdAt: 'desc' } },
    },
  })
  if (!product || !product.active) {
    return NextResponse.json({ error: 'Produit introuvable.' }, { status: 404 })
  }

  const related = await db.product.findMany({
    where: {
      active: true,
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    include: { category: { select: { name: true, slug: true } }, reviews: { where: { approved: true } } },
    take: 4,
    orderBy: { salesCount: 'desc' },
  })

  return NextResponse.json({
    product: mapProduct(product, true),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.rating,
      text: r.text,
      createdAt: r.createdAt.toISOString(),
    })),
    related: related.map((p) => mapProduct(p, true)),
  })
}
