import { NextRequest, NextResponse } from 'next/server'
import { resolveShippingOptions } from '@/lib/shipping'

export const dynamic = 'force-dynamic'

/** Tarifs de livraison disponibles pour un pays/ville (villes normalisées). */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const country = (body?.country || '').trim()
  const city = (body?.city || '').trim()

  if (!country) {
    return NextResponse.json({ error: 'Veuillez indiquer votre pays.' }, { status: 400 })
  }

  const { options, matchedCity, zone } = await resolveShippingOptions(country, city)

  if (options.length === 0) {
    return NextResponse.json({
      options: [],
      notAvailable: true,
      matchedCity,
      message:
        'Aucun tarif de livraison n\'est encore configuré pour cette destination. Vous pouvez demander un devis : l\'atelier vous répondra avec un tarif et un délai.',
    })
  }

  return NextResponse.json({
    options,
    notAvailable: false,
    matchedCity,
    zone,
  })
}
