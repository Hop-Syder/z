'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import useEmblaCarousel from 'embla-carousel-react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gem,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wand2,
} from 'lucide-react'
import { Link } from '@/lib/router'
import { useI18n } from '@/lib/i18n'
import { formatXOF } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRating } from '@/components/shop/star-rating'
import type { Product } from '@/lib/types'

/** Délai entre deux diapositives (ms) — doit rester aligné sur la barre de progression. */
const AUTOPLAY_MS = 6000
/** Nombre maximal de produits mis en avant dans le carrousel. */
const MAX_SLIDES = 6

/** Repli statique (ancien hero) affiché quand aucun produit n'est disponible. */
export type HeroFallback = {
  image: string
  imageMobile?: string
  alt: string
  badge: string
  title: string
  subtitle: string
  cta1Href: string
  cta1Label: string
  cta2Href: string
  cta2Label: string
}

const TRUST_CHIPS = [
  { icon: Truck, key: 'home.carousel.shipFast' },
  { icon: ShieldCheck, key: 'home.carousel.cod' },
  { icon: Gem, key: 'home.carousel.handmade' },
]

/** Squelette plein écran pendant le chargement de l'API. */
function HeroSkeleton() {
  return (
    <section className="relative min-h-[88svh] overflow-hidden bg-noir" aria-hidden="true">
      <Skeleton className="absolute inset-0 h-full w-full rounded-none opacity-20" />
      <div className="relative z-10 mx-auto flex min-h-[88svh] max-w-3xl flex-col items-center justify-center gap-5 px-4 text-center">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-10 w-3/4 max-w-sm" />
        <Skeleton className="h-4 w-2/3 max-w-md" />
        <div className="mt-4 flex items-center gap-3">
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-12 w-40" />
        </div>
      </div>
    </section>
  )
}

export function HeroCarousel({
  products,
  loading,
  demo,
  fallback,
}: {
  products: Product[]
  loading: boolean
  demo?: boolean
  fallback?: HeroFallback
}) {
  const { t } = useI18n()
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: products.length > 1 })
  const [selected, setSelected] = useState(0)
  const [paused, setPaused] = useState(false)
  const [userTookOver, setUserTookOver] = useState(false)

  const hasSlides = products.length > 0
  const showControls = products.length > 1

  // Suivi de la diapositive active.
  useEffect(() => {
    if (!emblaApi) return
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap())
    onSelect()
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi])

  // Défilement automatique, suspendu au survol/focus et dès que le visiteur
  // navigue manuellement (flèches ou points) : il garde le contrôle.
  useEffect(() => {
    if (!emblaApi || !showControls || userTookOver || paused) return
    const id = window.setInterval(() => emblaApi.scrollNext(), AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [emblaApi, paused, userTookOver, showControls])

  const stopAutoplay = useCallback(() => setUserTookOver(true), [])
  const scrollPrev = useCallback(() => {
    stopAutoplay()
    emblaApi?.scrollPrev()
  }, [emblaApi, stopAutoplay])
  const scrollNext = useCallback(() => {
    stopAutoplay()
    emblaApi?.scrollNext()
  }, [emblaApi, stopAutoplay])
  const scrollTo = useCallback(
    (i: number) => {
      stopAutoplay()
      emblaApi?.scrollTo(i)
    },
    [emblaApi, stopAutoplay]
  )

  if (loading && !hasSlides) return <HeroSkeleton />

  if (!hasSlides) {
    // Aucun produit : on retombe sur le hero éditorial (pilotable back-office).
    const fb = fallback
    return (
      <section className="relative flex min-h-[88svh] items-center justify-center overflow-hidden bg-noir">
        {fb && (
          <>
            <Image
              src={fb.image}
              alt={fb.alt}
              fill
              priority
              sizes="100vw"
              className={`object-cover ${fb.imageMobile ? 'hidden md:block' : ''}`}
            />
            {fb.imageMobile && (
              <Image src={fb.imageMobile} alt={fb.alt} fill priority sizes="100vw" className="object-cover md:hidden" />
            )}
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-noir/70 via-noir/45 to-noir/85" aria-hidden="true" />
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center text-ivory">
          {demo && (
            <Badge variant="outline" className="mb-6 border-amber-200/40 bg-noir/50 text-amber-200 backdrop-blur">
              {t('home.badge.demo')}
            </Badge>
          )}
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">{fb?.badge}</p>
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">{fb?.title}</h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-stone-200 sm:text-base">{fb?.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 px-6">
              <Link to={fb?.cta1Href || '/catalogue'}>{fb?.cta1Label}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-ivory/60 bg-transparent px-6 text-ivory hover:bg-ivory hover:text-noir"
            >
              <Link to={fb?.cta2Href || '/catalogue?custom=1'}>{fb?.cta2Label}</Link>
            </Button>
          </div>
        </div>
      </section>
    )
  }

  const slides = products.slice(0, MAX_SLIDES)

  return (
    <section
      className="group/hero relative min-h-[88svh] overflow-hidden bg-noir"
      aria-roledescription="carousel"
      aria-label={t('home.carousel.aria')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Fenêtre Embla */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {slides.map((p, i) => {
            const isActive = i === selected
            const Heading = i === 0 ? 'h1' : 'h2'
            const priceFrom = p.customizable || p.variants.length > 0
            const lowStock = p.availability === 'in_stock' && p.stock > 0 && p.stock <= 5
            const showOrders = !lowStock && p.salesCount >= 3
            const rating = p.rating && p.reviewCount ? p.reviewCount : 0
            return (
              <div
                key={p.id}
                className="relative min-w-0 flex-[0_0_100%]"
                role="group"
                aria-roledescription="slide"
                aria-label={t('home.carousel.slide', { n: i + 1, total: slides.length })}
              >
                <div className="grid min-h-[88svh] md:grid-cols-[1.05fr_1fr]">
                  {/* Image produit : plein cadre en mobile, colonne droite en desktop */}
                  <div className="absolute inset-0 overflow-hidden md:relative md:order-2 md:inset-auto">
                    <motion.div
                      className="absolute inset-0"
                      initial={false}
                      animate={isActive ? { scale: 1.05 } : { scale: 1.01 }}
                      transition={{ duration: 7, ease: 'easeOut' }}
                    >
                      <Image
                        src={p.images[0]}
                        alt={t('home.carousel.imgAlt', { name: p.name })}
                        fill
                        priority={i === 0}
                        sizes="(max-width: 768px) 100vw, 52vw"
                        className="object-cover"
                      />
                    </motion.div>
                    {/* Voile mobile + fondu côté contenu en desktop */}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-noir via-noir/55 to-noir/25 md:hidden"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute inset-y-0 left-0 hidden w-28 bg-gradient-to-r from-noir to-transparent md:block"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Contenu orienté commande */}
                  <motion.div
                    className="relative z-10 flex min-h-[88svh] flex-col justify-end px-4 pb-24 pt-24 md:order-1 md:justify-center md:px-8 md:pb-24 md:pt-24 lg:px-14"
                    initial={false}
                    animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 14 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  >
                    <div className="max-w-xl">
                      {demo && i === selected && (
                        <Badge
                          variant="outline"
                          className="mb-5 border-amber-200/40 bg-noir/50 text-amber-200 backdrop-blur"
                        >
                          {t('home.badge.demo')}
                        </Badge>
                      )}
                      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
                        {p.categoryName}
                        <span aria-hidden="true" className="text-amber-400/60">·</span>
                        {t('home.carousel.madeIn')}
                      </p>
                      <Heading className="font-display text-3xl font-bold leading-tight text-ivory sm:text-4xl lg:text-5xl">
                        {p.name}
                      </Heading>
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-200 sm:text-base">
                        {p.shortDescription}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span className="font-display text-2xl font-bold text-ivory sm:text-3xl">
                          {priceFrom && (
                            <span className="mr-1.5 align-middle text-sm font-medium normal-case tracking-normal text-stone-300">
                              {t('home.carousel.from')}{' '}
                            </span>
                          )}
                          {formatXOF(p.basePrice)}
                        </span>
                        {rating > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <StarRating rating={p.rating ?? 0} />
                            <span className="text-xs text-stone-300">
                              {t('home.carousel.reviews', { n: rating })}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {lowStock && (
                          <Badge className="animate-pulse bg-primary text-primary-foreground">
                            {t('home.carousel.stockLeft', { n: p.stock })}
                          </Badge>
                        )}
                        {showOrders && (
                          <Badge variant="outline" className="gap-1.5 border-amber-300/30 bg-amber-500/10 text-amber-200">
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('home.carousel.orders', { n: p.salesCount })}
                          </Badge>
                        )}
                        <Badge variant="outline" className="border-ivory/20 bg-noir/40 text-stone-200 backdrop-blur">
                          {p.availability === 'in_stock'
                            ? t('home.carousel.readyShip')
                            : t('home.carousel.fabDays', { n: p.fabricationDays })}
                        </Badge>
                      </div>

                      {/* Appel à l'action principal : lancer la commande */}
                      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <Button asChild size="lg" className="h-12 px-7 text-base">
                          <Link to={`/produit/${p.slug}`} ariaLabel={t('home.carousel.orderAria', { name: p.name })}>
                            {p.customizable ? (
                              <>
                                <Wand2 className="h-5 w-5" aria-hidden="true" />
                                {t('home.carousel.orderCustom')}
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                                {t('home.carousel.order')}
                              </>
                            )}
                          </Link>
                        </Button>
                        <Link
                          to="/catalogue"
                          className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-stone-300 underline-offset-4 transition-colors hover:text-ivory hover:underline"
                        >
                          {t('home.carousel.all')}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>

                      {/* Réassurance */}
                      <div className="mt-7 flex flex-wrap gap-2">
                        {TRUST_CHIPS.map(({ icon: Icon, key }) => (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ivory/15 bg-noir/55 px-3 py-1.5 text-xs text-stone-200 backdrop-blur"
                          >
                            <Icon className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                            {t(key)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Flèches (desktop) */}
      {showControls && (
        <div className="pointer-events-none absolute inset-x-4 top-1/2 z-20 hidden -translate-y-1/2 justify-between md:flex">
          <button
            type="button"
            onClick={scrollPrev}
            aria-label={t('home.carousel.prev')}
            className="pointer-events-auto rounded-full border border-ivory/15 bg-noir/45 p-3 text-ivory opacity-0 backdrop-blur transition-all duration-300 hover:bg-noir/75 focus-visible:opacity-100 group-hover/hero:opacity-100"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={scrollNext}
            aria-label={t('home.carousel.next')}
            className="pointer-events-auto rounded-full border border-ivory/15 bg-noir/45 p-3 text-ivory opacity-0 backdrop-blur transition-all duration-300 hover:bg-noir/75 focus-visible:opacity-100 group-hover/hero:opacity-100"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Points + compteur */}
      {showControls && (
        <div className="absolute inset-x-0 bottom-5 z-20 flex items-center justify-center gap-3">
          <span className="sr-only" aria-live="polite">
            {t('home.carousel.slide', { n: selected + 1, total: slides.length })}
          </span>
          <div className="flex items-center gap-2">
            {slides.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => scrollTo(i)}
                aria-label={t('home.carousel.dotAria', { name: p.name })}
                aria-current={i === selected}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  i === selected ? 'w-7 bg-primary' : 'w-2.5 bg-ivory/35 hover:bg-ivory/60'
                }`}
              />
            ))}
          </div>
          <span className="hidden font-display text-xs tracking-widest text-stone-300/70 sm:inline">
            {String(selected + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>
      )}

      {/* Barre de progression du défilement automatique */}
      {showControls && !userTookOver && (
        <div className="absolute inset-x-0 bottom-0 z-20 h-[3px] bg-ivory/10" aria-hidden="true">
          <motion.div
            key={`progress-${selected}-${paused}`}
            className="h-full bg-primary"
            initial={paused ? { width: selected > 0 ? '100%' : '0%' } : { width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: AUTOPLAY_MS / 1000, ease: 'linear' }}
          />
        </div>
      )}
    </section>
  )
}
