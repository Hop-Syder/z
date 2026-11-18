import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('products')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })

  const data: Record<string, unknown> = {}
  const strFields = ['name', 'shortDescription', 'description', 'materials', 'dimensions', 'careInstructions', 'availability']
  for (const f of strFields) if (typeof body[f] === 'string') data[f] = body[f]
  const numFields = ['basePrice', 'stock', 'fabricationDays']
  for (const f of numFields) if (body[f] !== undefined) data[f] = Math.max(0, Number(body[f]) || 0)
  const boolFields = ['customizable', 'featured', 'isNew', 'bestSeller', 'demo', 'active']
  for (const f of boolFields) if (body[f] !== undefined) data[f] = !!body[f]
  if (Array.isArray(body.images)) data.images = JSON.stringify(body.images.slice(0, 8))
  if (Array.isArray(body.colors)) data.colors = JSON.stringify(body.colors)
  if (Array.isArray(body.variants)) data.variants = JSON.stringify(body.variants)
  if (Array.isArray(body.optionsConfig)) data.optionsConfig = JSON.stringify(body.optionsConfig)
  if (body.categoryId !== undefined) data.categoryId = body.categoryId || null

  try {
    await db.product.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Produit introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('products')
  if (denied) return denied
  const { id } = await ctx.params
  try {
    // Archivage (désactivation) pour préserver l'historique des commandes
    await db.product.update({ where: { id }, data: { active: false } })
  } catch {
    return NextResponse.json({ error: 'Produit introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true, message: 'Produit archivé (désactivé).' })
}
