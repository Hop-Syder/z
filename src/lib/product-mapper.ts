import { parseJson } from '@/lib/session-server'
import type { Product, ProductColor, OptionGroup, VariantGroup } from '@/lib/types'

type DbProduct = {
  id: string
  name: string
  slug: string
  shortDescription: string
  description: string
  basePrice: number
  images: string
  materials: string
  dimensions: string
  colors: string
  variants: string
  stock: number
  availability: string
  customizable: boolean
  optionsConfig: string
  fabricationDays: number
  careInstructions: string
  featured: boolean
  isNew: boolean
  bestSeller: boolean
  demo: boolean
  active: boolean
  salesCount: number
  categoryId: string | null
  createdAt: Date
  category?: { name: string; slug: string } | null
  reviews?: { rating: number; approved: boolean }[]
}

export function mapProduct(p: DbProduct, includeRating = false): Product {
  const reviews = includeRating ? (p.reviews || []).filter((r) => r.approved) : []
  const rating = reviews.length
    ? Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10
    : undefined
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    basePrice: p.basePrice,
    images: parseJson<string[]>(p.images, []),
    materials: p.materials,
    dimensions: p.dimensions,
    colors: parseJson<ProductColor[]>(p.colors, []),
    variants: parseJson<VariantGroup[]>(p.variants, []),
    stock: p.stock,
    availability: p.availability as Product['availability'],
    customizable: p.customizable,
    optionsConfig: parseJson<OptionGroup[]>(p.optionsConfig, []),
    fabricationDays: p.fabricationDays,
    careInstructions: p.careInstructions,
    featured: p.featured,
    isNew: p.isNew,
    bestSeller: p.bestSeller,
    demo: p.demo,
    active: p.active,
    salesCount: p.salesCount,
    categoryId: p.categoryId,
    categoryName: p.category?.name,
    categorySlug: p.category?.slug,
    createdAt: p.createdAt?.toISOString?.() ?? undefined,
    ...(includeRating ? { rating, reviewCount: reviews.length } : {}),
  }
}
