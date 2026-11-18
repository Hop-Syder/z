import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'
import { mapProduct } from '@/lib/product-mapper'

export const dynamic = 'force-dynamic'

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export async function GET() {
  const denied = await requireAdminSection('products')
  if (denied) return denied
  const products = await db.product.findMany({
    include: { category: { select: { name: true, slug: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ products: products.map((p) => mapProduct(p)) })
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminSection('products')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body?.name) return NextResponse.json({ error: 'Le nom du produit est requis.' }, { status: 400 })

  let slug = slugify(body.slug || body.name)
  const existing = await db.product.findUnique({ where: { slug } })
  if (existing) slug = `${slug}-${Date.now().toString(36).slice(-4)}`

  const product = await db.product.create({
    data: {
      name: body.name,
      slug,
      shortDescription: body.shortDescription || '',
      description: body.description || '',
      basePrice: Math.max(0, Number(body.basePrice) || 0),
      images: JSON.stringify(Array.isArray(body.images) ? body.images.slice(0, 8) : []),
      materials: body.materials || '',
      dimensions: body.dimensions || '',
      colors: JSON.stringify(Array.isArray(body.colors) ? body.colors : []),
      variants: JSON.stringify(Array.isArray(body.variants) ? body.variants : []),
      stock: Math.max(0, Number(body.stock) || 0),
      availability: body.availability || 'made_to_order',
      customizable: !!body.customizable,
      optionsConfig: JSON.stringify(Array.isArray(body.optionsConfig) ? body.optionsConfig : []),
      fabricationDays: Math.max(0, Number(body.fabricationDays) || 7),
      careInstructions: body.careInstructions || '',
      featured: !!body.featured,
      isNew: !!body.isNew,
      bestSeller: !!body.bestSeller,
      demo: !!body.demo,
      active: body.active !== false,
      categoryId: body.categoryId || null,
    },
  })
  return NextResponse.json({ ok: true, id: product.id, slug: product.slug })
}
