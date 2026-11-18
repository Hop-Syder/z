'use client'

import { useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

/**
 * Détecte si le composant est hydraté côté client.
 * Pattern recommandé (useSyncExternalStore) pour éviter les mismatches d'hydratation
 * avec les stores persistés (panier, favoris).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}
