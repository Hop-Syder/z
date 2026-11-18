import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { SHIPPING_ZONES } from '@/lib/constants'

export const dynamic = 'force-dynamic'

/**
 * Zones de livraison publiquement référencées :
 * pays actifs groupés par zone, villes desservies, prix et délais indicatifs.
 * Les données proviennent de la configuration réelle de l'atelier (table
 * ShippingRate) — ce qui est affiché ici se pilote depuis le back-office.
 */
export async function GET() {
  const rates = await db.shippingRate.findMany({ where: { active: true } })

  const byCountry = new Map<
    string,
    {
      country: string
      zone: string
      cities: string[]
      minPrice: number | null
      daysMin: number
      daysMax: number
      modes: string[]
    }
  >()

  for (const r of rates) {
    const entry = byCountry.get(r.country) || {
      country: r.country,
      zone: r.zone || 'autre',
      cities: [],
      minPrice: null,
      daysMin: r.daysMin,
      daysMax: r.daysMax,
      modes: [],
    }
    if (r.city && !entry.cities.includes(r.city)) entry.cities.push(r.city)
    // Le retrait à l'atelier n'est pas un coût de transport : ignoré pour
    // l'indication « à partir de » et les délais de transport.
    if (r.mode !== 'retrait') {
      entry.minPrice = entry.minPrice === null ? r.price : Math.min(entry.minPrice, r.price)
      entry.daysMin = Math.min(entry.daysMin, r.daysMin)
      entry.daysMax = Math.max(entry.daysMax, r.daysMax)
    }
    if (!entry.modes.includes(r.mode)) entry.modes.push(r.mode)
    byCountry.set(r.country, entry)
  }

  const zoneOrder = SHIPPING_ZONES.map((z) => z.id)
  const countries = [...byCountry.values()].sort(
    (a, b) =>
      zoneOrder.indexOf(a.zone) - zoneOrder.indexOf(b.zone) ||
      a.country.localeCompare(b.country, 'fr'),
  )

  const zones = SHIPPING_ZONES.filter((z) =>
    countries.some((c) => c.zone === z.id),
  ).map((z) => ({
    id: z.id,
    label: z.label,
    description: z.description,
    countries: countries.filter((c) => c.zone === z.id),
  }))

  return NextResponse.json({
    zones,
    totalCountries: countries.length,
    totalCities: countries.reduce((n, c) => n + c.cities.length, 0),
  })
}
