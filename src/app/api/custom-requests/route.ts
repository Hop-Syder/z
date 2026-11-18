import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** Demande de création sur mesure (« Créons ensemble votre idée »). */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const name = (body?.name || '').trim()
  const phone = (body?.phone || '').trim()
  const email = (body?.email || '').trim().toLowerCase()
  const type = (body?.type || '').trim()
  const description = (body?.description || '').trim()
  const budget = (body?.budget || '').trim()
  const dimensions = (body?.dimensions || '').trim()
  const desiredDate = (body?.desiredDate || '').trim()
  const inspiration = (body?.inspiration || '').trim()
  const attachments: string[] = Array.isArray(body?.attachments)
    ? body.attachments.filter((u: unknown) => typeof u === 'string').slice(0, 6)
    : []

  const missing: string[] = []
  if (!name) missing.push('Nom et prénom')
  if (!phone) missing.push('Téléphone')
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) missing.push('E-mail valide')
  if (!type) missing.push('Type de création')
  if (description.length < 10) missing.push('Description du projet (10 caractères minimum)')
  if (missing.length) {
    return NextResponse.json({ error: `Champs manquants : ${missing.join(', ')}.` }, { status: 400 })
  }

  const request = await db.customRequest.create({
    data: {
      name, phone, email, type, description, budget, dimensions, desiredDate,
      inspiration, attachments: JSON.stringify(attachments),
    },
  })

  return NextResponse.json({
    ok: true,
    id: request.id,
    message:
      'Votre demande a été transmise à l\'atelier. Nous vous répondons sous 48 h ouvrées avec une proposition et un devis.',
  })
}
