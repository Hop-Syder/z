import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const categories = await db.category.findMany({
    where: { active: true },
    orderBy: { order: 'asc' },
    include: { _count: { select: { products: { where: { active: true } } } } },
  })
  return NextResponse.json({
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      order: c.order,
      active: c.active,
      productCount: c._count.products,
    })),
  })
}
