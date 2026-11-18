'use client'

/* Tableau public des zones de livraison desservies (données réelles du back-office). */

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatXOF, delayLabel } from '@/lib/format'
import { Loader2, MapPin } from 'lucide-react'

type ZoneCountry = {
  country: string
  zone: string
  cities: string[]
  minPrice: number | null
  daysMin: number
  daysMax: number
  modes: string[]
}

type ZonesResponse = {
  zones: {
    id: string
    label: string
    description: string
    countries: ZoneCountry[]
  }[]
  totalCountries: number
  totalCities: number
}

const MAX_CITIES_SHOWN = 8

export function ServedZonesTable() {
  const [data, setData] = useState<ZonesResponse | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .get<ZonesResponse>('/api/shipping/zones')
      .then((d) => {
        if (!cancelled) setData(d)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (failed) return null

  if (!data) {
    return (
      <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Chargement des zones de livraison…
      </div>
    )
  }

  if (data.zones.length === 0) return null

  return (
    <div data-testid="zones-coverage">
      <p className="text-sm text-muted-foreground">
        {data.totalCountries} pays et {data.totalCities} villes référencés — tarifs et délais
        indicatifs, configurés par l&apos;atelier.
      </p>
      <div className="mt-3 overflow-hidden rounded-lg border">
        {data.zones.map((zone) => (
          <section key={zone.id}>
            <h3 className="bg-secondary/60 px-4 py-2.5 text-sm font-semibold">
              {zone.label}
              <span className="ml-2 hidden text-xs font-normal text-muted-foreground sm:inline">
                {zone.description}
              </span>
            </h3>
            {zone.countries.map((c) => (
              <div key={c.country} className="border-t px-4 py-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-medium">{c.country}</span>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    {delayLabel(c.daysMin, c.daysMax)}
                  </span>
                  <span className="whitespace-nowrap font-semibold text-primary">
                    {c.minPrice !== null ? `à partir de ${formatXOF(c.minPrice)}` : 'Sur devis'}
                  </span>
                </div>
                {c.cities.length > 0 ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    <MapPin className="mr-1 inline h-3 w-3 align-[-1px]" aria-hidden />
                    {c.cities.slice(0, MAX_CITIES_SHOWN).join(' · ')}
                    {c.cities.length > MAX_CITIES_SHOWN
                      ? ` + ${c.cities.length - MAX_CITIES_SHOWN} autres villes`
                      : ''}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Toutes les villes (sur devis si nécessaire)
                  </p>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
