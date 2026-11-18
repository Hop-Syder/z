import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('promos')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const data: Record<string, unknown> = {}
  if (typeof body?.type === 'string') data.type = body.type
  if (body?.value !== undefined) data.value = Math.max(0, Number(body.value) || 0)
  if (body?.minAmount !== undefined) data.minAmount = Math.max(0, Number(body.minAmount) || 0)
  if (body?.maxUses !== undefined) data.maxUses = Math.max(0, Number(body.maxUses) || 0)
  if (body?.active !== undefined) data.active = !!body.active
  if (body?.expiresAt !== undefined) data.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null
  try {
    await db.promoCode.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Code introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('promos')
  if (denied) return denied
  const { id } = await ctx.params
  await db.promoCode.delete({ where: { id } }).catch(() => null)
  return NextResponse.json({ ok: true })
}
