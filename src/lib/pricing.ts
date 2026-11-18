import type { OptionGroup, VariantGroup } from './types'

/**
 * Calcul du prix de personnalisation unitaire à partir de la configuration
 * des options et des réponses du client.
 * Cette fonction est partagée : le client l'utilise pour l'affichage en temps réel,
 * le serveur la réexécute pour valider le prix réel (ne jamais faire confiance au navigateur).
 */
export function computeCustomizationUnitPrice(
  optionsConfig: OptionGroup[],
  answers: Record<string, string>
): number {
  let total = 0
  for (const g of optionsConfig) {
    const raw = answers[g.id]
    const value = typeof raw === 'string' ? raw.trim() : ''
    switch (g.type) {
      case 'text':
      case 'textarea':
      case 'date':
      case 'number': {
        if (value) {
          total += g.priceDelta || 0
          if (g.perCharPrice) total += g.perCharPrice * value.length
        }
        break
      }
      case 'upload': {
        if (value) total += g.priceDelta || 0
        break
      }
      case 'select':
      case 'color':
      case 'symbol': {
        if (value) {
          total += g.priceDelta || 0
          const choice = g.choices?.find((c) => c.value === value)
          if (choice?.priceDelta) total += choice.priceDelta
        }
        break
      }
    }
  }
  return Math.max(0, Math.round(total))
}

/** Calcul du supplément lié aux variantes sélectionnées. */
export function computeVariantUnitPrice(
  variants: VariantGroup[],
  selections: Record<string, string>
): number {
  let total = 0
  for (const g of variants) {
    const value = selections[g.id]
    if (!value) continue
    const choice = g.choices.find((c) => c.value === value)
    if (choice?.priceDelta) total += choice.priceDelta
  }
  return Math.max(0, Math.round(total))
}

/** Validation des champs obligatoires du configurateur. */
export function validateOptionAnswers(
  optionsConfig: OptionGroup[],
  answers: Record<string, string>
): string[] {
  const errors: string[] = []
  for (const g of optionsConfig) {
    const value = (answers[g.id] || '').trim()
    if (g.required && !value) {
      errors.push(`« ${g.label} » est obligatoire.`)
      continue
    }
    if (value && g.maxLength && value.length > g.maxLength) {
      errors.push(`« ${g.label} » dépasse ${g.maxLength} caractères.`)
    }
  }
  return errors
}

export function validateVariantSelections(
  variants: VariantGroup[],
  selections: Record<string, string>
): string[] {
  const errors: string[] = []
  for (const g of variants) {
    if (g.required !== false && !selections[g.id]) {
      errors.push(`« ${g.label} » doit être choisi.`)
    }
  }
  return errors
}
