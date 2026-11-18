'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from './types'

type CartState = {
  items: CartItem[]
  add: (item: Omit<CartItem, 'key'> & { key?: string }) => string
  remove: (key: string) => void
  setQuantity: (key: string, quantity: number) => void
  clear: () => void
  count: () => number
  subtotal: () => number
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        const key = item.key || `c_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
        set((state) => ({ items: [...state.items, { ...item, key } as CartItem] }))
        return key
      },
      remove: (key) => set((state) => ({ items: state.items.filter((i) => i.key !== key) })),
      setQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key ? { ...i, quantity: Math.max(1, Math.min(99, quantity)) } : i
          ),
        })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((acc, i) => acc + i.quantity, 0),
      subtotal: () =>
        get().items.reduce(
          (acc, i) => acc + (i.basePrice + i.customizationUnitPrice) * i.quantity,
          0
        ),
    }),
    { name: 'alixco-cart-v1' }
  )
)

type FavoritesState = {
  favorites: string[]
  toggle: (productId: string) => void
  has: (productId: string) => boolean
}

export const useFavorites = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      toggle: (productId) =>
        set((state) => ({
          favorites: state.favorites.includes(productId)
            ? state.favorites.filter((f) => f !== productId)
            : [...state.favorites, productId],
        })),
      has: (productId) => get().favorites.includes(productId),
    }),
    { name: 'alixco-favorites-v1' }
  )
)
