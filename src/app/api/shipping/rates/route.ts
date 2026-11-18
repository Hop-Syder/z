import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** Tarifs de livraison disponibles pour un pays/ville. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const country = (body?.country || '').trim()
  const city = (body?.city || '').trim()

  if (!country) {
    return NextResponse.json({ error: 'Veuillez indiquer votre pays.' }, { status: 400 })
  }

  const rates = await db.shippingRate.findMany({
    where: { active: true, country: { equals: country } },
    orderBy: { price: 'asc' },
  })

  // Un tarif correspond si : (city vide = toutes villes) OU (city exacte)
  const matching = rates.filter((r) => !r.city || (city && r.city.toLowerCase() === city.toLowerCase()))

  if (matching.length === 0) {
    return NextResponse.json({
      options: [],
      notAvailable: true,
      message:
        'Aucun tarif de livraison n\'est encore configuré pour cette destination. Vous pouvez demander un devis : l\'atelier vous répondra avec un tarif et un délai.',
    })
  }

  return NextResponse.json({
    options: matching.map((r) => ({
      id: r.id,
      country: r.country,
      city: r.city,
      mode: r.mode,
      carrier: r.carrier,
      price: r.price,
      daysMin: r.daysMin,
      daysMax: r.daysMax,
    })),
    notAvailable: false,
  })
}
