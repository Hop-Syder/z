import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { mapProduct } from '@/lib/product-mapper'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [categories, featured, newArrivals, bestSellers, testimonials, galleryProducts] =
    await Promise.all([
      db.category.findMany({
        where: { active: true },
        orderBy: { order: 'asc' },
        include: { _count: { select: { products: { where: { active: true } } } } },
      }),
      db.product.findMany({
        where: { active: true, featured: true },
        include: { category: { select: { name: true, slug: true } }, reviews: { where: { approved: true } } },
        orderBy: { salesCount: 'desc' },
        take: 8,
      }),
      db.product.findMany({
        where: { active: true, isNew: true },
        include: { category: { select: { name: true, slug: true } }, reviews: { where: { approved: true } } },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      db.product.findMany({
        where: { active: true, bestSeller: true },
        include: { category: { select: { name: true, slug: true } }, reviews: { where: { approved: true } } },
        orderBy: { salesCount: 'desc' },
        take: 4,
      }),
      db.testimonial.findMany({ where: { approved: true }, orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }], take: 6 }),
      db.product.findMany({
        where: { active: true, featured: true },
        select: { images: true, name: true, slug: true },
        orderBy: { salesCount: 'desc' },
        take: 8,
      }),
    ])

  const settingsRows = await db.setting.findMany()
  const settings: Record<string, string> = {}
  for (const s of settingsRows) settings[s.key] = s.value

  const gallery = galleryProducts
    .map((p) => {
      const images = JSON.parse(p.images || '[]') as string[]
      return images[0] ? { image: images[0], name: p.name, slug: p.slug } : null
    })
    .filter(Boolean)

  return NextResponse.json({
    categories: categories.map((c) => ({
      id: c.id, name: c.name, slug: c.slug, description: c.description,
      image: c.image, order: c.order, productCount: c._count.products,
    })),
    featured: featured.map((p) => mapProduct(p, true)),
    newArrivals: newArrivals.map((p) => mapProduct(p, true)),
    bestSellers: bestSellers.map((p) => mapProduct(p, true)),
    testimonials: testimonials.map((t) => ({
      id: t.id, name: t.name, city: t.city, rating: t.rating, text: t.text, product: t.product,
    })),
    gallery,
    settings: {
      facebookUrl: settings.facebookUrl || '',
      instagramUrl: settings.instagramUrl || '',
      whatsappNumber: settings.whatsappNumber || '',
      announcement: settings.announcement || '',
      demoData: settings.demoData === 'true',
    },
  })
}
