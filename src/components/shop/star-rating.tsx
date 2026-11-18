'use client'

import { Star, StarHalf } from 'lucide-react'

export function StarRating({ rating, size = 'h-4 w-4', showValue }: { rating: number; size?: string; showValue?: boolean }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.4
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Note : ${rating} sur 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) return <Star key={i} className={`${size} fill-amber-500 text-amber-500`} />
        if (i === full && half) return <StarHalf key={i} className={`${size} fill-amber-500 text-amber-500`} />
        return <Star key={i} className={`${size} text-stone-300`} />
      })}
      {showValue && <span className="ml-1 text-sm text-muted-foreground">{rating.toFixed(1)}/5</span>}
    </span>
  )
}
