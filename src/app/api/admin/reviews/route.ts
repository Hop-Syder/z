import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const reviews = await db.review.findMany({
    include: { product: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({
    reviews: reviews.map((r) => ({
      id: r.id, productId: r.productId, productName: r.product.name, name: r.name,
      rating: r.rating, text: r.text, approved: r.approved, createdAt: r.createdAt.toISOString(),
    })),
  })
}
