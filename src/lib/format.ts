/* Formatage XOF, dates et libellés français. */

import { useLangStore } from './i18n'

/** Langue active (FR par défaut) — lue directement depuis le store. */
function currentLang(): 'fr' | 'en' {
  return useLangStore.getState().lang
}

export function formatXOF(amount: number): string {
  if (!Number.isFinite(amount)) amount = 0
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))
  return `${formatted} FCFA`
}

export function formatDate(dateStr: string | Date): string {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  return new Intl.DateTimeFormat(currentLang() === 'en' ? 'en-GB' : 'fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(dateStr: string | Date): string {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  return new Intl.DateTimeFormat(currentLang() === 'en' ? 'en-GB' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function delayLabel(daysMin: number, daysMax: number, lang: 'fr' | 'en' = 'fr'): string {
  if (lang === 'en') {
    if (daysMin === 0 && daysMax === 0) return 'Immediate'
    if (daysMin === daysMax) return `${daysMin} day${daysMin > 1 ? 's' : ''}`
    return `${daysMin} to ${daysMax} days`
  }
  if (daysMin === 0 && daysMax === 0) return 'Immédiat'
  if (daysMin === daysMax) return `${daysMin} jour${daysMin > 1 ? 's' : ''}`
  return `${daysMin} à ${daysMax} jours`
}

/** Familles de police pour l'aperçu de personnalisation. */
export const FONT_FAMILY_MAP: Record<string, string> = {
  'Élégante (serif)': 'Georgia, "Times New Roman", serif',
  'Moderne (sans)': '"Segoe UI", Arial, Helvetica, sans-serif',
  'Script (cursive)': '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive',
  'Capitales': 'Impact, "Arial Black", sans-serif',
}

export function fontFamilyFor(label?: string): string {
  if (!label) return 'Georgia, serif'
  return FONT_FAMILY_MAP[label] || 'Georgia, serif'
}
