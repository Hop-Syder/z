'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import useEmblaCarousel from 'embla-carousel-react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  ShoppingBag,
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

/** Délai entre deux diapositives (ms). */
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

/** Squelette aligné sur la grille du projet pendant le chargement de l'API. */
function HeroSkeleton() {
  return (
    <section className="overflow-hidden bg-noir" aria-hidden="true">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:py-16">
        <div className="order-2 flex flex-col items-start gap-4 lg:order-1">
          <Skeleton className="h-3 w-36 opacity-20" />
          <Skeleton className="h-10 w-4/5 max-w-md opacity-20" />
          <Skeleton className="h-8 w-44 opacity-20" />
          <Skeleton className="h-6 w-32 opacity-20" />
          <Skeleton className="mt-2 h-12 w-52 opacity-20" />
        </div>
        <Skeleton className="order-1 aspect-[4/3] w-full rounded-2xl opacity-20 sm:aspect-[16/10] lg:order-2 lg:aspect-[5/4]" />
      </div>
    </section>
  )
}

export function HeroCarousel({
  products,
  loading,
  fallback,
}: {
  products: Product[]
  loading: boolean
  fallback?: HeroFallback
}) {
  const { t } = useI18n()
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: products.length > 1 })
  const [selected, setSelected] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [hasAnnounced, setHasAnnounced] = useState(false)
  const [cycleKey, setCycleKey] = useState(0)

  const hasSlides = products.length > 0
  const showControls = products.length > 1
  const autoplayActive = showControls && !paused && !reducedMotion

  // Respect de prefers-reduced-motion côté client sans désynchroniser l'hydratation.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    Promise.resolve().then(() => setReducedMotion(mq.matches))
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Suivi de la diapositive active ; annonce polie uniquement après la 1re interaction/transition.
  useEffect(() => {
    if (!emblaApi) return
    const onSelect = () => {
      setSelected(emblaApi.selectedScrollSnap())
      setHasAnnounced(true)
    }
    const onReInit = () => setSelected(emblaApi.selectedScrollSnap())
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onReInit)
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onReInit)
    }
  }, [emblaApi])

  // Défilement automatique suspendu au survol/focus et réinitialisé à chaque interaction.
  useEffect(() => {
    if (!emblaApi || !autoplayActive) return
    const id = window.setTimeout(() => emblaApi.scrollNext(), AUTOPLAY_MS)
    return () => window.clearTimeout(id)
  }, [emblaApi, autoplayActive, selected, cycleKey])

  const scrollPrev = useCallback(() => {
    setCycleKey((k) => k + 1)
    emblaApi?.scrollPrev()
  }, [emblaApi])
  const scrollNext = useCallback(() => {
    setCycleKey((k) => k + 1)
    emblaApi?.scrollNext()
  }, [emblaApi])
  const scrollTo = useCallback(
    (i: number) => {
      setCycleKey((k) => k + 1)
      emblaApi?.scrollTo(i)
    },
    [emblaApi]
  )

  if (loading && !hasSlides) return <HeroSkeleton />

  if (!hasSlides) {
    // Aucun produit : on retombe sur le hero éditorial (pilotable back-office) aligné sur max-w-7xl.
    const fb = fallback
    return (
      <section className="relative overflow-hidden bg-noir">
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
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-16 text-center text-ivory sm:py-24">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">{fb?.badge}</p>
          <h1 className="max-w-3xl font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            {fb?.title}
          </h1>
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
      className="relative overflow-hidden bg-noir text-ivory"
      aria-roledescription="carousel"
      aria-label={t('home.carousel.aria')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-14 lg:py-16">
        {/* Fenêtre Embla alignée sur la grille du site */}
        <div className="overflow-hidden overscroll-x-contain touch-manipulation" ref={emblaRef}>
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
                  className="min-w-0 flex-[0_0_100%]"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={t('home.carousel.slide', { n: i + 1, total: slides.length })}
                >
                  <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
                    {/* Visuel produit encadré (même rythme visuel que la section Atelier) */}
                    <div className="relative order-1 aspect-[4/3] w-full overflow-hidden rounded-2xl border border-ivory/10 bg-stone-900 sm:aspect-[16/10] lg:order-2 lg:aspect-[5/4]">
                      <motion.div
                        className="absolute inset-0"
                        initial={false}
                        animate={isActive ? { scale: 1.04 } : { scale: 1 }}
                        transition={{ duration: 7, ease: 'easeOut' }}
                      >
                        <Image
                          src={p.images[0]}
                          alt={t('home.carousel.imgAlt', { name: p.name })}
                          fill
                          priority={i === 0}
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover"
                        />
                      </motion.div>
                    </div>

                    {/* Contenu orienté commande aligné sur la marge gauche du header */}
                    <motion.div
                      className="order-2 flex flex-col items-start lg:order-1"
                      initial={false}
                      animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 12 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      {p.categoryName && (
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
                          {p.categoryName}
                        </p>
                      )}
                      <Heading className="font-display text-2xl font-bold leading-snug text-balance text-ivory sm:text-3xl lg:text-[2rem]">
                        {p.name}
                      </Heading>
                      <div className="mt-4 h-0.5 w-14 bg-gold" aria-hidden="true" />

                      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span className="font-display text-xl font-bold text-ivory sm:text-2xl">
                          {priceFrom && (
                            <span className="mr-1.5 align-middle text-sm font-medium normal-case tracking-normal text-stone-300">
                              {t('home.carousel.from')}{' '}
                            </span>
                          )}
                          {formatXOF(p.basePrice)}
                        </span>
                        {rating > 0 && <StarRating rating={p.rating ?? 0} />}
                      </div>

                      {/* Un seul badge, le plus incitatif */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {lowStock ? (
                          <Badge className="animate-pulse bg-primary text-primary-foreground">
                            {t('home.carousel.stockLeft', { n: p.stock })}
                          </Badge>
                        ) : showOrders ? (
                          <Badge variant="outline" className="gap-1.5 border-amber-300/30 bg-amber-500/10 text-amber-200">
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('home.carousel.orders', { n: p.salesCount })}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-ivory/20 bg-white/5 text-stone-200">
                            {p.availability === 'in_stock'
                              ? t('home.carousel.readyShip')
                              : t('home.carousel.fabDays', { n: p.fabricationDays })}
                          </Badge>
                        )}
                      </div>

                      {/* Appel à l'action principal : lancer la commande */}
                      <div className="mt-7">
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
                      </div>
                    </motion.div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Pagination ultra-épurée luxe alignée dans le flux max-w-7xl */}
        {showControls && (
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-ivory/10 pt-5 sm:mt-10">
            <p className="sr-only" role="status" aria-live="polite">
              {hasAnnounced
                ? t('home.carousel.slide', { n: selected + 1, total: slides.length })
                : ''}
            </p>

            <div className="flex items-center gap-4">
              <span className="font-display text-sm tracking-[0.18em] text-ivory tabular-nums">
                <span className="font-semibold">{String(selected + 1).padStart(2, '0')}</span>
                <span className="mx-1.5 text-stone-500">/</span>
                <span className="text-stone-400">{String(slides.length).padStart(2, '0')}</span>
              </span>

              <nav aria-label={t('home.carousel.paginationAria')} className="flex items-center gap-1">
                {slides.map((p, i) => {
                  const isActive = i === selected
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => scrollTo(i)}
                      aria-label={t('home.carousel.dotAria', { name: p.name })}
                      aria-current={isActive ? 'true' : undefined}
                      className="group/dash flex h-8 min-w-6 touch-manipulation items-center justify-center px-0.5 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        className={`block rounded-full transition-all duration-300 ${isActive
                          ? 'h-[2.5px] w-9 bg-gradient-to-r from-primary to-gold'
                          : 'h-[1.5px] w-4 bg-ivory/30 group-hover/dash:w-5 group-hover/dash:bg-ivory/65'
                          }`}
                      />
                    </button>
                  )
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={scrollPrev}
                aria-label={t('home.carousel.prev')}
                className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-ivory/20 text-ivory/85 transition-colors hover:border-gold/70 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                aria-label={t('home.carousel.next')}
                className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-ivory/20 text-ivory/85 transition-colors hover:border-gold/70 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
