import { db } from '@/lib/db'
import { canonicalCity, normalizeCity } from '@/lib/constants'
import type { ShippingOption } from '@/lib/types'

/**
 * Résolution des tarifs de livraison côté serveur — source unique de vérité
 * partagée par /api/shipping/rates, /api/orders/quote et /api/orders.
 * Règles :
 *  - la ville saisie est ramenée à son nom canonique (accents, casse, tirets) ;
 *  - un tarif « ville » ne s'applique qu'à cette ville, un tarif « national »
 *    (city vide) couvre toutes les villes du pays ;
 *  - pour un même mode, les tarifs dédiés à la ville prennent le pas sur le
 *    tarif national, et les doublons (transporteur/prix/délais) sont supprimés.
 */

const MODE_ORDER: Record<string, number> = {
  domicile: 0,
  express: 1,
  relais: 2,
  standard: 3,
  retrait: 4,
}

type RateRow = {
  id: string
  country: string
  city: string
  zone: string
  mode: string
  carrier: string
  price: number
  daysMin: number
  daysMax: number
  active: boolean
}

export type ResolvedShipping = {
  /** Options triées (domicile → express → relais → standard → retrait). */
  options: ShippingOption[]
  /** Nom canonique retenu pour la ville saisie (ex. « abidjan » → « Abidjan »). */
  matchedCity: string
  /** Zone de référence du pays (benin, sous-region, afrique-ouest…). */
  zone: string
}

/** Liste plate des tarifs actifs correspondant à la destination, triés. */
export async function matchShippingRates(country: string, city: string): Promise<{
  rates: RateRow[]
  matchedCity: string
}> {
  const rows = await db.shippingRate.findMany({
    where: { active: true, country: { equals: country } },
    orderBy: { price: 'asc' },
  })
  const matchedCity = city ? canonicalCity(country, city) : ''
  const wanted = normalizeCity(matchedCity)

  // Regroupement par mode : tarifs ville dédiés > tarifs nationaux.
  const byMode = new Map<string, { specific: RateRow[]; generic: RateRow[] }>()
  for (const row of rows) {
    const isSpecific = !!row.city
    if (isSpecific && (!wanted || normalizeCity(row.city) !== wanted)) continue
    const entry = byMode.get(row.mode) || { specific: [], generic: [] }
    if (isSpecific) entry.specific.push(row)
    else entry.generic.push(row)
    byMode.set(row.mode, entry)
  }

  const kept: RateRow[] = []
  for (const { specific, generic } of byMode.values()) {
    const pool = specific.length > 0 ? specific : generic
    const seen = new Set<string>()
    for (const row of pool) {
      const key = `${row.carrier}|${row.price}|${row.daysMin}|${row.daysMax}`
      if (seen.has(key)) continue
      seen.add(key)
      kept.push(row)
    }
  }

  kept.sort(
    (a, b) =>
      (MODE_ORDER[a.mode] ?? 9) - (MODE_ORDER[b.mode] ?? 9) || a.price - b.price,
  )
  return { rates: kept, matchedCity }
}

/** Options de livraison (format API) pour une destination. */
export async function resolveShippingOptions(
  country: string,
  city: string,
): Promise<ResolvedShipping> {
  const { rates, matchedCity } = await matchShippingRates(country, city)
  const options: ShippingOption[] = rates.map((r) => ({
    id: r.id,
    country: r.country,
    city: r.city,
    zone: r.zone,
    mode: r.mode,
    carrier: r.carrier,
    price: r.price,
    daysMin: r.daysMin,
    daysMax: r.daysMax,
  }))
  const zone = rates[0]?.zone || ''
  return { options, matchedCity, zone }
}

/**
 * Contrôle serveur d'un tarif choisi pour une destination donnée.
 * Refuse un tarif d'une autre ville/pays (anti-falsification du prix).
 */
export async function rateForDestination(
  country: string,
  city: string,
  rateId: string,
): Promise<RateRow | null> {
  const { rates } = await matchShippingRates(country, city)
  return rates.find((r) => r.id === rateId) || null
}
