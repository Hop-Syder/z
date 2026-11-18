'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowRight,
  BadgePercent,
  Check,
  Eye,
  Gem,
  Globe,
  Image as ImageIcon,
  MapPin,
  Package,
  PackageSearch,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  Wand2,
} from 'lucide-react'
import { Link } from '@/lib/router'
import { api } from '@/lib/api'
import { useI18n } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/components/shop/product-card'
import { SectionTitle } from '@/components/shop/section-title'
import { StarRating } from '@/components/shop/star-rating'
import { NewsletterForm } from '@/components/shop/newsletter-form'
import type { Category, Product, SettingsDTO, TestimonialDTO } from '@/lib/types'

type HomeSettings = Pick<
  SettingsDTO,
  'facebookUrl' | 'instagramUrl' | 'whatsappNumber' | 'announcement' | 'demoData'
>

/** Contenu éditorial de la page d'accueil (pilotable depuis le back-office). */
type HomeContent = {
  hero?: Record<string, string>
  show?: Record<string, boolean>
}

type HomeData = {
  categories: Category[]
  featured: Product[]
  newArrivals: Product[]
  bestSellers: Product[]
  testimonials: TestimonialDTO[]
  gallery: { image: string; name: string; slug: string }[]
  settings: HomeSettings
}

const STEPS = [
  { icon: Search, titleKey: 'home.how.s1.title', textKey: 'home.how.s1.text' },
  { icon: Wand2, titleKey: 'home.how.s2.title', textKey: 'home.how.s2.text' },
  { icon: ShieldCheck, titleKey: 'home.how.s3.title', textKey: 'home.how.s3.text' },
  { icon: Truck, titleKey: 'home.how.s4.title', textKey: 'home.how.s4.text' },
]

const CUSTOM_ARGUMENTS = [
  { icon: Gem, titleKey: 'home.custom.arg1.title', textKey: 'home.custom.arg1.text' },
  { icon: ImageIcon, titleKey: 'home.custom.arg2.title', textKey: 'home.custom.arg2.text' },
  { icon: Package, titleKey: 'home.custom.arg3.title', textKey: 'home.custom.arg3.text' },
]

const MADE_TO_ORDER_POINT_KEYS = ['home.made.p1', 'home.made.p2', 'home.made.p3']

const CRAFT_POINT_KEYS = ['home.craft.p1', 'home.craft.p2', 'home.craft.p3']

const DELIVERY_POINTS = [
  { icon: MapPin, titleKey: 'home.delivery.p1.title', textKey: 'home.delivery.p1.text' },
  { icon: Globe, titleKey: 'home.delivery.p2.title', textKey: 'home.delivery.p2.text' },
  { icon: PackageSearch, titleKey: 'home.delivery.p3.title', textKey: 'home.delivery.p3.text' },
  { icon: BadgePercent, titleKey: 'home.delivery.p4.title', textKey: 'home.delivery.p4.text' },
]

/** Apparition au scroll, très subtile (opacity + 12px). */
function FadeIn({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  )
}

export function HomeView() {
  const { t } = useI18n()
  const [data, setData] = useState<HomeData | null>(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [homeContent, setHomeContent] = useState<HomeContent | null>(null)

  const loading = !data && !failed

  useEffect(() => {
    let cancelled = false
    api
      .get<HomeData>('/api/home')
      .then((d) => {
        if (cancelled) return
        setData(d)
        setFailed(false)
      })
      .catch(() => {
        if (cancelled) return
        setFailed(true)
        toast.error(t('home.error.load'))
      })
    api
      .get<{ settings: { home?: HomeContent } }>('/api/settings')
      .then((d) => {
        if (cancelled) return
        setHomeContent(d.settings.home || null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [reloadKey, t])

  const retry = () => {
    setFailed(false)
    setReloadKey((k) => k + 1)
  }

  // Contenu éditorial : la valeur saisie par l'administrateur prime, sinon
  // on retombe sur le texte par défaut traduit.
  const heroVal = (field: string) => (homeContent?.hero?.[`home.hero.${field}`] || '').trim()
  const showOn = (field: string) => homeContent?.show?.[`home.show.${field}`] !== false

  const heroImage = heroVal('image') || '/images/hero.jpg'
  const heroImageMobile = heroVal('imageMobile')
  const heroAlt = t('home.hero.alt')
  const cta1Href = heroVal('cta1Href') || '/catalogue'
  const cta2Href = heroVal('cta2Href') || '/catalogue?custom=1'
  const deliveryImage = heroVal('deliveryImage') || '/images/livraison.jpg'

  return (
    <div className="flex flex-col">
      {/* 1. HERO */}
      <section className="relative flex min-h-[88svh] items-center justify-center overflow-hidden bg-noir">
        <Image
          src={heroImage}
          alt={heroAlt}
          fill
          priority
          sizes="100vw"
          className={`object-cover ${heroImageMobile ? 'hidden md:block' : ''}`}
        />
        {heroImageMobile && (
          <Image
            src={heroImageMobile}
            alt={heroAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover md:hidden"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-b from-noir/70 via-noir/45 to-noir/85"
          aria-hidden="true"
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center text-ivory"
        >
          {data?.settings.demoData && (
            <Badge
              variant="outline"
              className="mb-6 border-amber-200/40 bg-noir/50 text-amber-200 backdrop-blur"
            >
              {t('home.badge.demo')}
            </Badge>
          )}
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            {heroVal('badge') || t('home.hero.badge')}
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            {heroVal('title') || t('home.hero.title')}
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-stone-200 sm:text-base">
            {heroVal('subtitle') || t('home.hero.subtitle')}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 px-6">
              <Link to={cta1Href}>{heroVal('cta1Label') || t('home.cta.catalog')}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-ivory/60 bg-transparent px-6 text-ivory hover:bg-ivory hover:text-noir"
            >
              <Link to={cta2Href}>{heroVal('cta2Label') || t('home.cta.customize')}</Link>
            </Button>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-noir/50 px-4 py-2 text-xs text-amber-100 backdrop-blur">
            <Truck className="h-4 w-4 text-amber-400" aria-hidden="true" />
            {t('home.hero.shipping')}
          </div>
        </motion.div>
      </section>

      {/* Erreur de chargement */}
      {failed && (
        <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-20 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent">
            <AlertTriangle className="h-7 w-7 text-primary" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-semibold">{t('home.error.title')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('home.error.text')}</p>
          <Button onClick={retry} className="mt-5 h-11">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('home.error.retry')}
          </Button>
        </div>
      )}

      {/* Squelette de chargement */}
      {loading && (
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
          <Skeleton className="mx-auto mb-3 h-4 w-40" />
          <Skeleton className="mx-auto mb-2 h-8 w-72" />
          <Skeleton className="mx-auto mb-8 h-4 w-96 max-w-full" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {data && (
        <>
          {/* 2. CATÉGORIES PRINCIPALES */}
          {showOn('categories') && data.categories.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn>
                <SectionTitle
                  overline={t('home.cat.overline')}
                  title={t('home.cat.title')}
                  subtitle={t('home.cat.subtitle')}
                />
              </FadeIn>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {data.categories.map((c) => (
                  <Link
                    key={c.id}
                    to={`/categorie/${c.slug}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-xl border bg-secondary"
                    aria-label={t('home.cat.aria', { name: c.name })}
                  >
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={`Créations de la catégorie ${c.name}`}
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-noir/85 via-noir/25 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                      <h3 className="font-display text-base font-semibold text-ivory sm:text-lg">
                        {c.name}
                      </h3>
                      <p className="text-xs text-stone-300">
                        {t('home.cat.count', {
                          count: c.productCount,
                          s: c.productCount === 1 ? '' : 's',
                          p: c.productCount === 1 ? '' : 's',
                        })}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* 3. MEILLEURES VENTES */}
          {showOn('bestsellers') && data.bestSellers.length > 0 && (
            <section className="bg-secondary/60 py-14 sm:py-20">
              <div className="mx-auto w-full max-w-7xl px-4">
                <FadeIn className="mb-6 flex flex-wrap items-end justify-between gap-4">
                  <SectionTitle align="left" overline={t('home.best.overline')} title={t('home.best.title')} />
                  <Button asChild variant="outline" className="h-11 shrink-0">
                    <Link to="/catalogue?best=1">{t('common.seeAll')}</Link>
                  </Button>
                </FadeIn>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                  {data.bestSellers.map((p, i) => (
                    <ProductCard key={p.id} product={p} priority={i < 2} />
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 4. NOUVEAUTÉS */}
          {showOn('new') && data.newArrivals.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <SectionTitle align="left" overline={t('home.new.overline')} title={t('home.new.title')} />
                <Button asChild variant="outline" className="h-11 shrink-0">
                  <Link to="/catalogue?new=1">{t('common.seeAll')}</Link>
                </Button>
              </FadeIn>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                {data.newArrivals.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 2} />
                ))}
              </div>
            </section>
          )}

          {/* 5. CRÉATIONS PERSONNALISÉES */}
          {showOn('custom') && (
            <section className="bg-noir py-14 text-ivory sm:py-20">
              <div className="mx-auto w-full max-w-7xl px-4">
                <FadeIn>
                  <SectionTitle
                    light
                    overline={t('home.custom.overline')}
                    title={t('home.custom.title')}
                    subtitle={t('home.custom.subtitle')}
                  />
                </FadeIn>
                <div className="grid gap-4 md:grid-cols-3">
                  {CUSTOM_ARGUMENTS.map((arg, i) => {
                    const Icon = arg.icon
                    return (
                      <FadeIn key={arg.titleKey} delay={i * 0.05}>
                        <article className="h-full rounded-xl border border-white/10 bg-white/5 p-6">
                          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-gold/15">
                            <Icon className="h-5 w-5 text-amber-400" aria-hidden="true" />
                          </span>
                          <h3 className="font-display text-lg font-semibold text-amber-100">
                            {t(arg.titleKey)}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-stone-300">{t(arg.textKey)}</p>
                        </article>
                      </FadeIn>
                    )
                  })}
                </div>
                <FadeIn className="mt-8 flex flex-col items-center gap-4">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button asChild size="lg" className="h-11 px-6">
                      <Link to="/categorie/bijoux">{t('home.custom.cta1')}</Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="h-11 border-gold/50 bg-transparent px-6 text-amber-200 hover:bg-gold hover:text-noir"
                    >
                      <Link to="/sur-mesure">{t('footer.shop.custom')}</Link>
                    </Button>
                  </div>
                  <p className="inline-flex items-center gap-2 text-xs text-stone-400">
                    <Eye className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    {t('home.custom.preview')}
                  </p>
                </FadeIn>
              </div>
            </section>
          )}

          {/* 6. COMMENT ÇA MARCHE ? */}
          <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
            <FadeIn>
              <SectionTitle
                overline={t('home.how.overline')}
                title={t('home.how.title')}
                subtitle={t('home.how.subtitle')}
              />
            </FadeIn>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => {
                const Icon = step.icon
                return (
                  <FadeIn key={step.titleKey} delay={i * 0.05}>
                    <article className="relative h-full rounded-xl border bg-card p-6">
                      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-accent">
                        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                        {t('home.how.step', { n: i + 1 })}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold">{t(step.titleKey)}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {t(step.textKey)}
                      </p>
                    </article>
                  </FadeIn>
                )
              })}
            </div>
          </section>

          {/* 7. CRÉATIONS RÉALISÉES SUR COMMANDE */}
          <section className="bg-secondary/60 py-14 sm:py-20">
            <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 lg:grid-cols-2">
              <FadeIn className="relative aspect-[4/3] overflow-hidden rounded-xl border lg:order-1">
                <Image
                  src="/images/atelier.jpg"
                  alt="Atelier Alixco Luxe : établi en bois, outils de gravure et créations en cours de fabrication"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </FadeIn>
              <FadeIn delay={0.1} className="lg:order-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  {t('home.made.overline')}
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('home.made.title')}</h2>
                <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t('home.made.text')}
                </p>
                <ul className="mt-5 space-y-2 text-sm">
                  {MADE_TO_ORDER_POINT_KEYS.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/catalogue?avail=made_to_order"
                  className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  {t('home.made.link')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </FadeIn>
            </div>
          </section>

          {/* 8. TÉMOIGNAGES CLIENTS */}
          {showOn('testimonials') && data.testimonials.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn>
                <SectionTitle
                  overline={t('home.testi.overline')}
                  title={t('home.testi.title')}
                  subtitle={t('home.testi.subtitle')}
                />
              </FadeIn>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.testimonials.map((tst, i) => (
                  <FadeIn key={tst.id} delay={(i % 3) * 0.05}>
                    <article className="flex h-full flex-col gap-3 rounded-xl border bg-card p-6">
                      <StarRating rating={tst.rating} />
                      <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                        &laquo; {tst.text} &raquo;
                      </blockquote>
                      <footer>
                        <p className="text-sm font-semibold">{tst.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {tst.city} — {tst.product}
                        </p>
                      </footer>
                    </article>
                  </FadeIn>
                ))}
              </div>
            </section>
          )}

          {/* 9. GALERIE DE RÉALISATIONS */}
          {showOn('gallery') && data.gallery.length > 0 && (
            <section className="bg-secondary/60 py-14 sm:py-20">
              <div className="mx-auto w-full max-w-7xl px-4">
                <FadeIn>
                  <SectionTitle
                    overline={t('home.gallery.overline')}
                    title={t('home.gallery.title')}
                    subtitle={t('home.gallery.subtitle')}
                  />
                </FadeIn>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
                  {data.gallery.map((g, i) => (
                    <Link
                      key={g.slug}
                      to={`/produit/${g.slug}`}
                      className={`group relative overflow-hidden rounded-lg border bg-secondary ${
                        i === 0 ? 'aspect-square md:col-span-2 md:row-span-2' : 'aspect-square'
                      }`}
                      aria-label={t('home.gallery.aria', { name: g.name })}
                    >
                      <Image
                        src={g.image}
                        alt={`Réalisation artisanale : ${g.name}`}
                        fill
                        sizes={
                          i === 0
                            ? '(max-width: 768px) 50vw, 50vw'
                            : '(max-width: 768px) 50vw, 25vw'
                        }
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-noir/0 transition-colors group-hover:bg-noir/30"
                        aria-hidden="true"
                      />
                      <div className="absolute inset-x-0 bottom-0 translate-y-2 p-3 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100">
                        <span className="rounded-full bg-noir/80 px-3 py-1 text-xs text-ivory backdrop-blur">
                          {g.name}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 10. SAVOIR-FAIRE ARTISANAL */}
          {showOn('artisan') && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <div className="grid items-center gap-8 lg:grid-cols-2">
                <FadeIn className="relative aspect-[4/3] overflow-hidden rounded-xl border">
                  <Image
                    src="/images/savoir-faire.jpg"
                    alt="Mains d'artisan gravant délicatement un bijou à la main dans l'atelier"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </FadeIn>
                <FadeIn delay={0.1}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                    {t('home.craft.overline')}
                  </p>
                  <h2 className="font-display text-2xl font-bold sm:text-3xl">
                    {heroVal('artisanTitle') || t('home.craft.title')}
                  </h2>
                  <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                  <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {heroVal('artisanText') || t('home.craft.text')}
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {CRAFT_POINT_KEYS.map((key) => (
                      <li key={key} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{t(key)}</span>
                      </li>
                    ))}
                  </ul>
                </FadeIn>
              </div>
            </section>
          )}

          {/* 11. LIVRAISON BÉNIN & AFRIQUE */}
          {showOn('delivery') && (
            <section className="bg-secondary/60 py-14 sm:py-20">
              <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 lg:grid-cols-2">
                <FadeIn className="relative aspect-[4/3] overflow-hidden rounded-xl border lg:order-1">
                  <Image
                    src={deliveryImage}
                    alt="Colis Alixco Luxe soigneusement emballé, prêt pour la livraison au Bénin et en Afrique"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </FadeIn>
                <FadeIn delay={0.1} className="lg:order-2">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                    {t('home.delivery.overline')}
                  </p>
                  <h2 className="font-display text-2xl font-bold sm:text-3xl">
                    {heroVal('deliveryTitle') || t('home.delivery.title')}
                  </h2>
                  <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                  {heroVal('deliveryText') && (
                    <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {heroVal('deliveryText')}
                    </p>
                  )}
                  <ul className="mt-5 space-y-4">
                    {DELIVERY_POINTS.map((point) => {
                      const Icon = point.icon
                      return (
                        <li key={point.titleKey} className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent">
                            <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{t(point.titleKey)}</p>
                            <p className="text-sm text-muted-foreground">{t(point.textKey)}</p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-5 text-xs italic text-muted-foreground">
                    {t('home.delivery.note')}
                  </p>
                </FadeIn>
              </div>
            </section>
          )}

          {/* 12. NEWSLETTER */}
          {showOn('newsletter') && (
            <section className="bg-accent py-14 sm:py-20">
              <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center">
                <FadeIn className="flex flex-col items-center">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent-foreground">
                    Newsletter
                  </p>
                  <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('home.news.title')}</h2>
                  <p className="mt-3 max-w-xl text-sm text-accent-foreground/80 sm:text-base">
                    {t('home.news.text')}
                  </p>
                  <div className="mt-6 w-full max-w-md">
                    <NewsletterForm light={false} />
                  </div>
                </FadeIn>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
