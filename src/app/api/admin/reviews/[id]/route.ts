import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (typeof body?.approved !== 'boolean') {
    return NextResponse.json({ error: 'Statut de validation requis.' }, { status: 400 })
  }
  try {
    await db.review.update({ where: { id }, data: { approved: body.approved } })
  } catch {
    return NextResponse.json({ error: 'Avis introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const { id } = await ctx.params
  await db.review.delete({ where: { id } }).catch(() => null)
  return NextResponse.json({ ok: true })
}
