import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCustomer } from '@/lib/session-server'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const customer = await getCustomer()
  if (!customer) return NextResponse.json({ error: 'Connectez-vous d\'abord.' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const label = (body?.label || 'Domicile').trim()
  const country = (body?.country || 'Bénin').trim()
  const city = (body?.city || '').trim()
  const commune = (body?.commune || '').trim()
  const quarter = (body?.quarter || '').trim()
  const street = (body?.street || '').trim()
  const instructions = (body?.instructions || '').trim()

  if (!city) return NextResponse.json({ error: 'Ville requise.' }, { status: 400 })

  const count = await db.address.count({ where: { customerId: customer.id } })
  if (count >= 8) {
    return NextResponse.json({ error: 'Limite de 8 adresses atteinte.' }, { status: 400 })
  }

  const address = await db.address.create({
    data: { customerId: customer.id, label, country, city, commune, quarter, street, instructions },
  })
  return NextResponse.json({ ok: true, id: address.id, message: 'Adresse enregistrée.' })
}

export async function DELETE(req: NextRequest) {
  const customer = await getCustomer()
  if (!customer) return NextResponse.json({ error: 'Connectez-vous d\'abord.' }, { status: 401 })
  const id = req.nextUrl.searchParams.get('id') || ''
  const address = await db.address.findUnique({ where: { id } })
  if (!address || address.customerId !== customer.id) {
    return NextResponse.json({ error: 'Adresse introuvable.' }, { status: 404 })
  }
  await db.address.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
