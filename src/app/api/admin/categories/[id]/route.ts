import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('categories')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const data: Record<string, unknown> = {}
  if (typeof body?.name === 'string') data.name = body.name
  if (typeof body?.description === 'string') data.description = body.description
  if (typeof body?.image === 'string') data.image = body.image
  if (body?.order !== undefined) data.order = Number(body.order) || 0
  if (body?.active !== undefined) data.active = !!body.active
  try {
    await db.category.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Catégorie introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('categories')
  if (denied) return denied
  const { id } = await ctx.params
  const count = await db.product.count({ where: { categoryId: id } })
  if (count > 0) {
    return NextResponse.json(
      { error: `Cette catégorie contient ${count} produit(s). Déplacez-les avant suppression.` },
      { status: 400 }
    )
  }
  await db.category.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
