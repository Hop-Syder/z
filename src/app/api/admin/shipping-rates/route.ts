import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'
import { COUNTRY_ZONE } from '@/lib/constants'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const rates = await db.shippingRate.findMany({
    orderBy: [{ country: 'asc' }, { city: 'asc' }, { price: 'asc' }],
  })
  return NextResponse.json({ rates })
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body?.country) return NextResponse.json({ error: 'Pays requis.' }, { status: 400 })
  const zone =
    typeof body.zone === 'string' && body.zone
      ? body.zone
      : COUNTRY_ZONE[body.country] || ''
  const rate = await db.shippingRate.create({
    data: {
      country: body.country,
      city: body.city || '',
      zone,
      mode: body.mode || 'domicile',
      carrier: body.carrier || '',
      price: Math.max(0, Number(body.price) || 0),
      daysMin: Math.max(0, Number(body.daysMin) || 1),
      daysMax: Math.max(0, Number(body.daysMax) || 3),
      active: body.active !== false,
    },
  })
  return NextResponse.json({ ok: true, id: rate.id })
}
