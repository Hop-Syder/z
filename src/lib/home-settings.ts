/* Clés de contenu de la page d'accueil stockées dans la table Setting. */

export const HOME_HERO_KEYS = [
  'home.hero.badge',
  'home.hero.title',
  'home.hero.subtitle',
  'home.hero.description',
  'home.hero.cta1Label',
  'home.hero.cta1Href',
  'home.hero.cta2Label',
  'home.hero.cta2Href',
  'home.hero.image',
  'home.hero.imageMobile',
  'home.hero.artisanTitle',
  'home.hero.artisanText',
  'home.hero.deliveryTitle',
  'home.hero.deliveryText',
  'home.hero.deliveryImage',
] as const

export const HOME_SHOW_KEYS = [
  'home.show.categories',
  'home.show.featured',
  'home.show.bestsellers',
  'home.show.new',
  'home.show.custom',
  'home.show.testimonials',
  'home.show.artisan',
  'home.show.gallery',
  'home.show.delivery',
  'home.show.newsletter',
] as const

export const ALL_HOME_KEYS: string[] = [...HOME_HERO_KEYS, ...HOME_SHOW_KEYS]

export type HomeState = {
  hero: Record<string, string>
  show: Record<string, boolean>
}

/** Valeurs brutes stockées ('' si absent) + booléens ('0' → false, sinon true). */
export function buildHomeState(rows: { key: string; value: string }[]): HomeState {
  const byKey = new Map(rows.map((r) => [r.key, r.value]))
  const hero: Record<string, string> = {}
  for (const key of HOME_HERO_KEYS) {
    hero[key] = byKey.get(key) ?? ''
  }
  const show: Record<string, boolean> = {}
  for (const key of HOME_SHOW_KEYS) {
    show[key] = byKey.get(key) !== '0'
  }
  return { hero, show }
}
