import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const data: Record<string, unknown> = {}
  if (typeof body?.name === 'string') data.name = body.name
  if (typeof body?.city === 'string') data.city = body.city
  if (typeof body?.text === 'string') data.text = body.text
  if (body?.rating !== undefined) data.rating = Math.min(5, Math.max(1, Number(body.rating) || 5))
  if (body?.approved !== undefined) data.approved = !!body.approved
  if (body?.featured !== undefined) data.featured = !!body.featured
  try {
    await db.testimonial.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Témoignage introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const { id } = await ctx.params
  await db.testimonial.delete({ where: { id } }).catch(() => null)
  return NextResponse.json({ ok: true })
}
