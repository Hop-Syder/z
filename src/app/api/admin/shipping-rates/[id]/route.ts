import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const data: Record<string, unknown> = {}
  if (typeof body?.country === 'string') data.country = body.country
  if (typeof body?.city === 'string') data.city = body.city
  if (typeof body?.zone === 'string') data.zone = body.zone
  if (typeof body?.mode === 'string') data.mode = body.mode
  if (typeof body?.carrier === 'string') data.carrier = body.carrier
  if (body?.price !== undefined) data.price = Math.max(0, Number(body.price) || 0)
  if (body?.daysMin !== undefined) data.daysMin = Math.max(0, Number(body.daysMin) || 0)
  if (body?.daysMax !== undefined) data.daysMax = Math.max(0, Number(body.daysMax) || 0)
  if (body?.active !== undefined) data.active = !!body.active
  try {
    await db.shippingRate.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Tarif introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const { id } = await ctx.params
  await db.shippingRate.delete({ where: { id } }).catch(() => null)
  return NextResponse.json({ ok: true })
}
