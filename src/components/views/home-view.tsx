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
  PenTool,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  Wand2,
} from 'lucide-react'
import { Link } from '@/lib/router'
import { api } from '@/lib/api'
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
  {
    icon: Search,
    title: 'Choisissez votre création',
    text: "Parcourez le catalogue et trouvez la pièce qui vous ressemble : bijou, tableau ou objet du quotidien.",
  },
  {
    icon: Wand2,
    title: 'Personnalisez-la en temps réel',
    text: "Saisissez votre texte, choisissez la police et les finitions : l'aperçu se met à jour instantanément.",
  },
  {
    icon: ShieldCheck,
    title: 'Validez et payez en toute sécurité',
    text: "Vérifiez le récapitulatif puis réglez par Mobile Money, virement bancaire ou paiement à la livraison.",
  },
  {
    icon: Truck,
    title: "Suivez la fabrication jusqu'à la livraison",
    text: "Votre création est façonnée à la main puis expédiée : suivez chaque étape en ligne.",
  },
]

const CUSTOM_ARGUMENTS = [
  {
    icon: Gem,
    title: 'Gravure de bijoux',
    text: "Prénoms, dates et messages gravés à la main sur nos bracelets, colliers et bagues.",
  },
  {
    icon: ImageIcon,
    title: 'Tableaux sur photo',
    text: "Envoyez votre photographie : notre artiste la transforme en tableau unique.",
  },
  {
    icon: Package,
    title: 'Objets du quotidien',
    text: "Tasses, porte-clés et textiles : personnalisez les objets qui vous accompagnent chaque jour.",
  },
]

const MADE_TO_ORDER_POINTS = [
  "Fabrication lancée uniquement après validation de votre commande",
  "Délai de fabrication indiqué en toute transparence sur chaque fiche produit",
  "Contrôle qualité avant chaque expédition",
]

const CRAFT_POINTS = [
  "Gravure réalisée à la main, pièce par pièce, dans notre atelier de Cotonou",
  "Matériaux soigneusement choisis auprès d'artisans et de fournisseurs de confiance",
  "Chaque création est unique et signée par l'artisan qui l'a façonnée",
]

const DELIVERY_POINTS = [
  {
    icon: MapPin,
    title: 'Cotonou en 24 à 72 heures',
    text: "Livraison rapide dans tout le Grand Cotonou.",
  },
  {
    icon: Globe,
    title: 'Partenaires en sous-région',
    text: "Expéditions suivies vers le Togo, le Niger, le Ghana, le Nigeria, la Côte d'Ivoire et au-delà.",
  },
  {
    icon: PackageSearch,
    title: 'Suivi de commande en ligne',
    text: "De la fabrication à la livraison, suivez chaque étape de votre commande.",
  },
  {
    icon: BadgePercent,
    title: 'Frais de port offerts dès 50 000 FCFA',
    text: "Au Bénin, la livraison est offerte pour vos commandes éligibles.",
  },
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
  const [data, setData] = useState<HomeData | null>(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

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
        toast.error("Impossible de charger le contenu de la boutique. Vérifiez votre connexion.")
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const retry = () => {
    setFailed(false)
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="flex flex-col">
      {/* 1. HERO */}
      <section className="relative flex min-h-[88svh] items-center justify-center overflow-hidden bg-noir">
        <Image
          src="/images/hero.jpg"
          alt="Bijoux gravés et créations artisanales Alixco Luxe disposés sur un établi d'atelier"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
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
              Données de démonstration
            </Badge>
          )}
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Atelier artisanal — Cotonou, Bénin
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Des créations uniques, pensées pour vous
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-stone-200 sm:text-base">
            Découvrez mon monde artisanal : bijoux gravés, tableaux personnalisés et objets uniques,
            façonnés à la main à Cotonou. Chaque création raconte une histoire, exprime une émotion
            et devient une pièce unique qui vous ressemble.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 px-6">
              <Link to="/catalogue">Découvrir nos créations</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-ivory/60 bg-transparent px-6 text-ivory hover:bg-ivory hover:text-noir"
            >
              <Link to="/catalogue?custom=1">Personnaliser mon produit</Link>
            </Button>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-noir/50 px-4 py-2 text-xs text-amber-100 backdrop-blur">
            <Truck className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Livraison au Bénin et partout en Afrique
          </div>
        </motion.div>
      </section>

      {/* Erreur de chargement */}
      {failed && (
        <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-20 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent">
            <AlertTriangle className="h-7 w-7 text-primary" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-semibold">Impossible de charger la boutique</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Vérifiez votre connexion internet puis réessayez.
          </p>
          <Button onClick={retry} className="mt-5 h-11">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Réessayer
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
          {data.categories.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn>
                <SectionTitle
                  overline="Nos univers"
                  title="Catégories principales"
                  subtitle="Bijoux, décoration, accessoires et idées cadeaux : explorez les collections façonnées dans notre atelier."
                />
              </FadeIn>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {data.categories.map((c) => (
                  <Link
                    key={c.id}
                    to={`/categorie/${c.slug}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-xl border bg-secondary"
                    aria-label={`Voir la catégorie ${c.name}`}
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
                        {c.productCount} création{c.productCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* 3. MEILLEURES VENTES */}
          {data.bestSellers.length > 0 && (
            <section className="bg-secondary/60 py-14 sm:py-20">
              <div className="mx-auto w-full max-w-7xl px-4">
                <FadeIn className="mb-6 flex flex-wrap items-end justify-between gap-4">
                  <SectionTitle align="left" overline="Coups de cœur" title="Meilleures ventes" />
                  <Button asChild variant="outline" className="h-11 shrink-0">
                    <Link to="/catalogue?best=1">Voir tout</Link>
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
          {data.newArrivals.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <SectionTitle align="left" overline="Dernières créations" title="Nouveautés" />
                <Button asChild variant="outline" className="h-11 shrink-0">
                  <Link to="/catalogue?new=1">Voir tout</Link>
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
          <section className="bg-noir py-14 text-ivory sm:py-20">
            <div className="mx-auto w-full max-w-7xl px-4">
              <FadeIn>
                <SectionTitle
                  light
                  overline="Sur mesure"
                  title="Votre imagination, notre savoir-faire"
                  subtitle="Gravez un prénom, immortalisez une photo, créez l'objet qui vous ressemble : le prix se met à jour en temps réel pendant que vous personnalisez votre création."
                />
              </FadeIn>
              <div className="grid gap-4 md:grid-cols-3">
                {CUSTOM_ARGUMENTS.map((arg, i) => {
                  const Icon = arg.icon
                  return (
                    <FadeIn key={arg.title} delay={i * 0.05}>
                      <article className="h-full rounded-xl border border-white/10 bg-white/5 p-6">
                        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-gold/15">
                          <Icon className="h-5 w-5 text-amber-400" aria-hidden="true" />
                        </span>
                        <h3 className="font-display text-lg font-semibold text-amber-100">
                          {arg.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-stone-300">{arg.text}</p>
                      </article>
                    </FadeIn>
                  )
                })}
              </div>
              <FadeIn className="mt-8 flex flex-col items-center gap-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg" className="h-11 px-6">
                    <Link to="/categorie/bijoux">Personnaliser un bijou</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="h-11 border-gold/50 bg-transparent px-6 text-amber-200 hover:bg-gold hover:text-noir"
                  >
                    <Link to="/sur-mesure">Créons ensemble votre idée</Link>
                  </Button>
                </div>
                <p className="inline-flex items-center gap-2 text-xs text-stone-400">
                  <Eye className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Aperçu en temps réel sur chaque fiche produit
                </p>
              </FadeIn>
            </div>
          </section>

          {/* 6. COMMENT ÇA MARCHE ? */}
          <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
            <FadeIn>
              <SectionTitle
                overline="Simple et transparent"
                title="Comment ça marche ?"
                subtitle="De votre idée à la livraison, nous vous accompagnons à chaque étape."
              />
            </FadeIn>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => {
                const Icon = step.icon
                return (
                  <FadeIn key={step.title} delay={i * 0.05}>
                    <article className="relative h-full rounded-xl border bg-card p-6">
                      <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-accent">
                        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                        Étape {i + 1}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold">{step.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {step.text}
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
                  Notre engagement
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  Créations réalisées sur commande
                </h2>
                <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Chez Alixco Luxe, rien n&apos;est produit en série : chaque pièce est façonnée à la
                  main après validation de votre commande, dans notre atelier de Cotonou. Le délai
                  de fabrication est indiqué sur chaque fiche produit, en toute transparence.
                </p>
                <ul className="mt-5 space-y-2 text-sm">
                  {MADE_TO_ORDER_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/catalogue?avail=made_to_order"
                  className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  Découvrir les créations sur commande
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </FadeIn>
            </div>
          </section>

          {/* 8. TÉMOIGNAGES CLIENTS */}
          {data.testimonials.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:py-20">
              <FadeIn>
                <SectionTitle
                  overline="Ils nous font confiance"
                  title="Témoignages clients"
                  subtitle="Les mots de nos clients, de Cotonou à travers l'Afrique."
                />
              </FadeIn>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.testimonials.map((t, i) => (
                  <FadeIn key={t.id} delay={(i % 3) * 0.05}>
                    <article className="flex h-full flex-col gap-3 rounded-xl border bg-card p-6">
                      <StarRating rating={t.rating} />
                      <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                        &laquo; {t.text} &raquo;
                      </blockquote>
                      <footer>
                        <p className="text-sm font-semibold">{t.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.city} — {t.product}
                        </p>
                      </footer>
                    </article>
                  </FadeIn>
                ))}
              </div>
            </section>
          )}

          {/* 9. GALERIE DE RÉALISATIONS */}
          {data.gallery.length > 0 && (
            <section className="bg-secondary/60 py-14 sm:py-20">
              <div className="mx-auto w-full max-w-7xl px-4">
                <FadeIn>
                  <SectionTitle
                    overline="Galerie"
                    title="Nos réalisations"
                    subtitle="Quelques créations façonnées pour nos clients. Cliquez pour découvrir le produit."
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
                      aria-label={`Découvrir la réalisation ${g.name}`}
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
                  Savoir-faire
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  Un artisanat d&apos;exception, façonné à la main
                </h2>
                <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Depuis notre atelier de Cotonou, nous travaillons le métal, le cuir et le bois
                  avec patience et précision. Chaque commande est une rencontre : la vôtre.
                </p>
                <ul className="mt-5 space-y-2 text-sm">
                  {CRAFT_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </FadeIn>
            </div>
          </section>

          {/* 11. LIVRAISON BÉNIN & AFRIQUE */}
          <section className="bg-secondary/60 py-14 sm:py-20">
            <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 lg:grid-cols-2">
              <FadeIn className="relative aspect-[4/3] overflow-hidden rounded-xl border lg:order-1">
                <Image
                  src="/images/livraison.jpg"
                  alt="Colis Alixco Luxe soigneusement emballé, prêt pour la livraison au Bénin et en Afrique"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </FadeIn>
              <FadeIn delay={0.1} className="lg:order-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Livraison
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  Livraison au Bénin et en Afrique
                </h2>
                <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
                <ul className="mt-5 space-y-4">
                  {DELIVERY_POINTS.map((point) => {
                    const Icon = point.icon
                    return (
                      <li key={point.title} className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent">
                          <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{point.title}</p>
                          <p className="text-sm text-muted-foreground">{point.text}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-5 text-xs italic text-muted-foreground">
                  Tarifs réels configurés par l&apos;atelier, affichés avant paiement.
                </p>
              </FadeIn>
            </div>
          </section>

          {/* 12. NEWSLETTER */}
          <section className="bg-accent py-14 sm:py-20">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center">
              <FadeIn className="flex flex-col items-center">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent-foreground">
                  Newsletter
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Restons en contact</h2>
                <p className="mt-3 max-w-xl text-sm text-accent-foreground/80 sm:text-base">
                  Recevez en avant-première nos nouveautés, nos offres exclusives et nos idées
                  cadeaux personnalisées. Promis, pas de spam.
                </p>
                <div className="mt-6 w-full max-w-md">
                  <NewsletterForm light={false} />
                </div>
              </FadeIn>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
