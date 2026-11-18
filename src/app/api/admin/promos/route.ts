import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdminSection('promos')
  if (denied) return denied
  const promos = await db.promoCode.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ promos })
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminSection('promos')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  const code = (body?.code || '').trim().toUpperCase()
  if (!code) return NextResponse.json({ error: 'Code requis.' }, { status: 400 })
  const existing = await db.promoCode.findUnique({ where: { code } })
  if (existing) return NextResponse.json({ error: 'Ce code existe déjà.' }, { status: 409 })

  const promo = await db.promoCode.create({
    data: {
      code,
      type: body.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(0, Number(body.value) || 0),
      minAmount: Math.max(0, Number(body.minAmount) || 0),
      active: body.active !== false,
      maxUses: Math.max(0, Number(body.maxUses) || 0),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    },
  })
  return NextResponse.json({ ok: true, id: promo.id })
}
