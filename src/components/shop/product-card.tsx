'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Badge } from '@/components/ui/badge'
import { formatXOF } from '@/lib/format'
import { AVAILABILITY } from '@/lib/constants'
import type { Product } from '@/lib/types'
import { useFavorites } from '@/lib/store'
import { useI18n } from '@/lib/i18n'
import { Heart } from 'lucide-react'

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const fav = useFavorites()
  const { t } = useI18n()
  const isFav = fav.favorites.includes(product.id)
  const avail = AVAILABILITY[product.availability]

  return (
    <Link
      href={`#/produit/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border bg-card shadow-sm transition-all hover:shadow-lg hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={t('card.view.aria', { name: product.name })}
    >
      <div className="relative aspect-square overflow-hidden bg-secondary">
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            priority={priority}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">{t('card.comingSoon')}</div>
        )}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {product.isNew && <Badge className="bg-primary text-primary-foreground border-0">{t('card.badge.new')}</Badge>}
          {product.bestSeller && <Badge className="bg-noir text-amber-200 border-0">{t('card.badge.best')}</Badge>}
        </div>
        <button
          type="button"
          aria-label={isFav ? t('card.fav.remove') : t('card.fav.add')}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow-sm transition-colors hover:bg-white"
          onClick={(e) => {
            e.preventDefault()
            fav.toggle(product.id)
          }}
        >
          <Heart className={`h-4 w-4 ${isFav ? 'fill-primary text-primary' : 'text-stone-500'}`} />
        </button>
        {product.customizable && (
          <div className="absolute bottom-2 left-2">
            <Badge className="bg-white/95 text-orange-700 border border-orange-200">{t('card.badge.custom')}</Badge>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {product.categoryName && (
          <span className="text-xs uppercase tracking-wide text-muted-foreground">{product.categoryName}</span>
        )}
        <h3 className="font-display text-base font-semibold leading-snug line-clamp-2">{product.name}</h3>
        {product.shortDescription && (
          <p className="text-sm text-muted-foreground line-clamp-2">{product.shortDescription}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-bold text-primary">{formatXOF(product.basePrice)}</span>
          {avail && <span className="text-xs text-muted-foreground">{avail.label}</span>}
        </div>
      </div>
    </Link>
  )
}
