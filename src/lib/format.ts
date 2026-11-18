/* Formatage XOF, dates et libellés français. */

export function formatXOF(amount: number): string {
  if (!Number.isFinite(amount)) amount = 0
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))
  return `${formatted} FCFA`
}

export function formatDate(dateStr: string | Date): string {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(dateStr: string | Date): string {
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function delayLabel(daysMin: number, daysMax: number): string {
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
