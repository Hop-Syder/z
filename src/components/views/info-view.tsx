'use client'

/* Vue « Pages d'information » : à propos, contact, FAQ, livraison, retours, CGV, confidentialité, entretien, personnalisation. */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { formatXOF } from '@/lib/format'
import { FAQ_ITEMS } from '@/lib/constants'
import { EmptyState } from '@/components/shop/empty-state'
import { ServedZonesTable } from '@/components/shop/zones-coverage'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Hammer,
  Fingerprint,
  HeartHandshake,
  Facebook,
  Instagram,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Clock,
  Truck,
  PackageCheck,
  ShieldCheck,
  RotateCcw,
  Gem,
  ShoppingBag,
  Shirt,
  Frame,
  CupSoda,
  TreePine,
  MousePointerClick,
  SlidersHorizontal,
  ClipboardCheck,
  Sparkles,
  ArrowRight,
  FileWarning,
  Loader2,
  Globe,
  Lock,
  UserCheck,
  Database,
  CheckCircle2,
  Send,
  type LucideIcon,
} from 'lucide-react'
import type { SettingsDTO } from '@/lib/types'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const PAGE_META: Record<string, { title: string; overline: string }> = {
  'a-propos': { title: "À propos d'Alixco Luxe", overline: 'Notre histoire' },
  contact: { title: 'Nous contacter', overline: 'Contact' },
  faq: { title: 'Questions fréquentes', overline: 'Aide' },
  livraison: { title: 'Livraison', overline: 'Aide' },
  retours: { title: 'Retours et garanties', overline: 'Aide' },
  cgv: { title: 'Conditions générales de vente', overline: 'Informations légales' },
  confidentialite: { title: 'Confidentialité', overline: 'Informations légales' },
  entretien: { title: "Guide d'entretien", overline: 'Conseils' },
  personnalisation: { title: 'La personnalisation chez Alixco Luxe', overline: 'Savoir-faire' },
}

const VALUES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Hammer,
    title: 'Fait main à Cotonou',
    text: 'Chaque pièce est réalisée à la main dans notre atelier, avec des matériaux choisis.',
  },
  {
    icon: Fingerprint,
    title: 'Pièces uniques',
    text: 'Aucune création ne se ressemble : la vôtre est pensée et fabriquée pour vous.',
  },
  {
    icon: HeartHandshake,
    title: 'Proximité client',
    text: 'Nous vous accompagnons avant, pendant et après votre commande, avec le même soin.',
  },
]

const CARE_GUIDE: { icon: LucideIcon; title: string; tips: string[] }[] = [
  {
    icon: Gem,
    title: 'Bijoux gravés',
    tips: [
      'Éviter l\'eau, les parfums et les produits chlorés.',
      'Nettoyer délicatement avec un chiffon doux.',
      'Ranger chaque pièce individuellement pour éviter les rayures.',
    ],
  },
  {
    icon: ShoppingBag,
    title: 'Cuir',
    tips: [
      'Nourrir régulièrement le cuir avec un baume adapté.',
      'Éviter l\'immersion dans l\'eau.',
    ],
  },
  {
    icon: Shirt,
    title: 'Textiles personnalisés',
    tips: [
      'Laver à l\'envers à 30 °C.',
      'Ne pas repasser directement l\'impression.',
    ],
  },
  {
    icon: Frame,
    title: 'Tableaux',
    tips: [
      'Éviter le soleil direct et l\'humidité.',
      'Dépoussiérer avec un chiffon sec.',
    ],
  },
  {
    icon: CupSoda,
    title: 'Céramique & verre gravés',
    tips: [
      'Compatibles avec le lave-vaisselle.',
      'Éviter les chocs thermiques.',
    ],
  },
  {
    icon: TreePine,
    title: 'Bois',
    tips: [
      'Éviter l\'humidité prolongée.',
      'Appliquer occasionnellement une huile nourrissante.',
    ],
  },
]

const CUSTOM_STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: MousePointerClick,
    title: 'Choisir',
    text: 'Sélectionnez une création personnalisable dans le catalogue de l\'atelier.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Configurer',
    text: 'Composez votre création avec l\'aperçu en temps réel : texte, police, couleur, photo…',
  },
  {
    icon: ClipboardCheck,
    title: 'Valider',
    text: 'Vérifiez votre aperçu. Pour les créations complexes, l\'atelier envoie une maquette à valider.',
  },
  {
    icon: Hammer,
    title: 'Fabrication artisanale',
    text: 'Votre création est réalisée à la main dans notre atelier de Cotonou.',
  },
  {
    icon: Truck,
    title: 'Livraison suivie',
    text: 'Votre colis est préparé avec soin, expédié et suivi jusqu\'à votre adresse.',
  },
]

function InfoSection({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
        <Icon className="h-4 w-4 shrink-0 text-primary" />
        {title}
      </h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

/* Formulaire de contact (page Contact) : envoi d'une demande d'information à l'atelier. */
function ContactForm() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' })
  const [attempted, setAttempted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [inlineError, setInlineError] = useState('')

  const update = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const validate = () => {
    const errors: Record<string, string> = {}
    if (!form.name.trim()) errors.name = 'Votre nom est requis.'
    if (!form.phone.trim()) errors.phone = 'Votre téléphone est requis.'
    if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Saisissez une adresse e-mail valide.'
    if (form.message.trim().length < 10) errors.message = 'Votre message doit contenir au moins 10 caractères.'
    return errors
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setAttempted(true)
    const errors = validate()
    if (Object.keys(errors).length > 0) {
      toast.error('Veuillez corriger les champs indiqués.')
      return
    }
    setSubmitting(true)
    setInlineError('')
    api
      .post<{ ok: boolean }>('/api/custom-requests', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        type: "Demande d'information",
        description: form.message.trim(),
      })
      .then(() => {
        setSent(true)
        toast.success('Message envoyé — réponse sous 48 h ouvrées.')
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : 'Envoi impossible. Veuillez réessayer.'
        setInlineError(msg)
        toast.error(msg)
      })
      .finally(() => setSubmitting(false))
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center rounded-md border border-emerald-200 bg-emerald-50 p-6 text-center">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        <p className="mt-2 font-semibold text-emerald-900">Message envoyé à l&apos;atelier</p>
        <p className="mt-1 text-sm text-emerald-800">Réponse sous 48 h ouvrées.</p>
        <Button
          variant="outline"
          className="mt-4 h-11"
          onClick={() => {
            setSent(false)
            setForm({ name: '', phone: '', email: '', message: '' })
            setAttempted(false)
          }}
        >
          Envoyer un autre message
        </Button>
      </div>
    )
  }

  const errors = attempted ? validate() : {}
  const hasErr = (key: string) => !!errors[key]

  return (
    <form onSubmit={submit} className="space-y-4" aria-label="Formulaire de contact">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ct-name">
            Nom <span aria-hidden className="text-red-700">*</span>
          </Label>
          <Input
            id="ct-name"
            className={`mt-1 ${hasErr('name') ? 'border-red-400' : ''}`}
            value={form.name}
            onChange={(e) => update({ name: e.target.value })}
            autoComplete="name"
          />
          {hasErr('name') && (
            <p className="mt-1 text-xs text-red-700" role="alert">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="ct-phone">
            Téléphone <span aria-hidden className="text-red-700">*</span>
          </Label>
          <Input
            id="ct-phone"
            type="tel"
            className={`mt-1 ${hasErr('phone') ? 'border-red-400' : ''}`}
            value={form.phone}
            onChange={(e) => update({ phone: e.target.value })}
            placeholder="+229 01 02 03 04 05"
            autoComplete="tel"
          />
          {hasErr('phone') && (
            <p className="mt-1 text-xs text-red-700" role="alert">
              {errors.phone}
            </p>
          )}
        </div>
      </div>
      <div>
        <Label htmlFor="ct-email">
          E-mail <span aria-hidden className="text-red-700">*</span>
        </Label>
        <Input
          id="ct-email"
          type="email"
          className={`mt-1 ${hasErr('email') ? 'border-red-400' : ''}`}
          value={form.email}
          onChange={(e) => update({ email: e.target.value })}
          placeholder="vous@exemple.com"
          autoComplete="email"
        />
        {hasErr('email') && (
          <p className="mt-1 text-xs text-red-700" role="alert">
            {errors.email}
          </p>
        )}
      </div>
      <div>
        <Label htmlFor="ct-message">
          Message <span aria-hidden className="text-red-700">*</span>
        </Label>
        <Textarea
          id="ct-message"
          rows={5}
          className={`mt-1 ${hasErr('message') ? 'border-red-400' : ''}`}
          value={form.message}
          onChange={(e) => update({ message: e.target.value })}
          placeholder="Votre question, votre idée, votre besoin…"
        />
        <p
          className={`mt-1 text-xs ${
            attempted && form.message.trim().length < 10 ? 'text-red-700' : 'text-muted-foreground'
          }`}
        >
          {form.message.trim().length} caractères — minimum 10.
        </p>
      </div>
      {inlineError && (
        <p className="text-sm text-red-700" role="alert">
          {inlineError}
        </p>
      )}
      <Button type="submit" className="h-11 w-full sm:w-auto" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        Envoyer le message
      </Button>
    </form>
  )
}

export function InfoView({ slug }: { slug: string }) {
  const [settings, setSettings] = useState<SettingsDTO | null>(null)
  const [dbPage, setDbPage] = useState<{ title: string; content: string } | null>(null)
  const [dbPageChecked, setDbPageChecked] = useState(false)

  useEffect(() => {
    api
      .get<{ settings: SettingsDTO }>('/api/settings')
      .then((res) => setSettings(res.settings))
      .catch(() => setSettings(null))
  }, [])

  /* Page éditoriale administrée : si une page publiée existe pour ce slug
     (créée dans le back-office), son contenu prime sur le contenu par défaut. */
  useEffect(() => {
    let cancelled = false
    api
      .get<{ page: { title: string; content: string } }>(`/api/pages/${slug}`)
      .then((res) => {
        if (cancelled) return
        setDbPage(res.page || null)
        setDbPageChecked(true)
      })
      .catch(() => {
        if (cancelled) return
        setDbPage(null)
        setDbPageChecked(true)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  const meta = PAGE_META[slug]

  /* Slug inconnu : page administrée si elle existe, sinon EmptyState + liste. */
  if (!meta && !dbPage) {
    if (!dbPageChecked) {
      return (
        <div className="flex min-h-[50vh] items-center justify-center" role="status">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
        </div>
      )
    }
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <EmptyState
          icon={FileWarning}
          title="Page introuvable"
          description="Cette page n'existe pas ou a été déplacée."
          actionLabel="Retour à l'accueil"
          actionTo="/"
        />
        <nav className="mt-6" aria-label="Pages d'information">
          <p className="mb-3 text-sm font-semibold">Pages utiles</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {Object.entries(PAGE_META).map(([s, m]) => (
              <li key={s}>
                <Link
                  to={`/info/${s}`}
                  className="flex items-center justify-between rounded-md border bg-card px-4 py-3 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-accent/50"
                >
                  {m.title}
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    )
  }

  const waDigits = (settings?.whatsappNumber || '').replace(/[^0-9]/g, '')

  const dbContent = (dbPage?.content || '').trim()
  const pageTitle = (dbPage?.title || '').trim() || meta?.title || 'Informations'
  const pageOverline = meta?.overline || 'Informations'

  let content: React.ReactNode = null
  if (dbContent) {
    /* Contenu éditorial saisi dans le back-office (remplace la page par défaut). */
    content = <div className="whitespace-pre-wrap leading-relaxed">{dbContent}</div>
  } else if (slug === 'a-propos') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Alixco Luxe est un atelier artisanal basé à Cotonou, au Bénin. Nous créons des objets
          d&apos;art, confectionnons et personnalisons des tableaux, gravons des bijoux et
          personnalisons des accessoires, des vêtements et des objets du quotidien.
        </p>
        <blockquote className="rounded-md border-l-4 border-gold bg-accent/60 p-4 font-display text-lg italic text-accent-foreground">
          « Chaque création raconte une histoire, exprime une émotion. »
        </blockquote>
        <div className="relative aspect-[16/10] overflow-hidden rounded-lg border bg-secondary">
          <Image
            src="/images/atelier.jpg"
            alt="L'atelier Alixco Luxe : savoir-faire artisanal à Cotonou"
            fill
            sizes="(min-width: 768px) 672px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-md border bg-secondary/40 p-4 text-center">
              <Icon className="mx-auto h-6 w-6 text-primary" />
              <p className="mt-2 font-semibold">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
        <p className="text-center font-display text-lg italic">Votre imagination, notre savoir-faire.</p>
        {settings?.facebookUrl && (
          <div className="text-center">
            <Button variant="outline" className="h-11" asChild>
              <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer">
                <Facebook className="h-4 w-4" />
                Suivre l&apos;atelier sur Facebook
              </a>
            </Button>
          </div>
        )}
      </div>
    )
  } else if (slug === 'contact') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Une question sur une création, une commande en cours ou un devis ? L&apos;atelier vous répond
          sous 48 h ouvrées.
        </p>
        <dl className="grid gap-3 sm:grid-cols-2">
          {settings?.contactEmail && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">E-mail</dt>
                <dd className="break-all text-sm font-medium">
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {settings.contactEmail}
                  </a>
                </dd>
              </div>
            </div>
          )}
          {settings?.contactPhone && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Téléphone</dt>
                <dd className="text-sm font-medium">
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s/g, '')}`}
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {settings.contactPhone}
                  </a>
                </dd>
              </div>
            </div>
          )}
          {settings?.shopAddress && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Atelier</dt>
                <dd className="text-sm font-medium">{settings.shopAddress}</dd>
              </div>
            </div>
          )}
          {waDigits && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">WhatsApp</dt>
                <dd className="text-sm font-medium">
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    Discuter avec l&apos;atelier
                  </a>
                </dd>
              </div>
            </div>
          )}
          {settings?.facebookUrl && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <Facebook className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Facebook</dt>
                <dd className="text-sm font-medium">
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    Notre page Facebook
                  </a>
                </dd>
              </div>
            </div>
          )}
          {settings?.instagramUrl && (
            <div className="flex items-start gap-3 rounded-md border bg-secondary/50 p-4">
              <Instagram className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Instagram</dt>
                <dd className="text-sm font-medium">
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    Notre compte Instagram
                  </a>
                </dd>
              </div>
            </div>
          )}
        </dl>
        <div className="rounded-md border p-5">
          <h2 className="font-display text-lg font-semibold">Écrire à l&apos;atelier</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Le formulaire ci-dessous transmet votre message directement à l&apos;atelier.
          </p>
          <ContactForm />
        </div>
      </div>
    )
  } else if (slug === 'faq') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Les réponses aux questions les plus souvent posées à l&apos;atelier. Une autre interrogation ?
          Nous sommes à votre écoute.
        </p>
        <Accordion type="single" collapsible>
          {FAQ_ITEMS.map((item, i) => (
            <AccordionItem key={item.q} value={`faq-${i}`}>
              <AccordionTrigger className="text-left text-sm font-semibold sm:text-base">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed p-6 text-center">
          <p className="font-semibold">Une autre question ? Écrivez-nous</p>
          <p className="text-sm text-muted-foreground">
            L&apos;atelier vous répond personnellement, sous 48 h ouvrées.
          </p>
          <Button className="h-11" asChild>
            <Link to="/info/contact">Nous contacter</Link>
          </Button>
        </div>
      </div>
    )
  } else if (slug === 'livraison') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Chaque création est préparée avec soin puis expédiée depuis notre atelier de Cotonou, au Bénin.
        </p>
        <InfoSection icon={MapPin} title="Zones desservies en Afrique">
          <p>
            Cotonou, Porto-Novo, Lomé, Abidjan, Dakar, Niamey, Ouagadougou, Accra, Lagos, Bamako,
            Douala, Libreville… La carte ci-dessous reflète les tarifs réellement configurés par
            l&apos;atelier : si votre ville n&apos;apparaît pas, un devis de livraison est proposé
            automatiquement.
          </p>
          <ServedZonesTable />
        </InfoSection>
        <InfoSection icon={MapPin} title="Au Bénin">
          <p>
            Nous livrons à Cotonou et dans les principales villes du pays, selon les modes de livraison
            configurés par l&apos;atelier (domicile, point relais, retrait à l&apos;atelier). Les modes
            disponibles et leurs tarifs s&apos;affichent automatiquement lors de votre commande.
          </p>
        </InfoSection>
        <InfoSection icon={Globe} title="Expédition en Afrique de l'Ouest et Centrale">
          <p>
            Nous expédions au Togo, au Niger, au Burkina Faso, au Ghana, au Nigeria, en Côte d&apos;Ivoire,
            au Sénégal, au Mali, au Cameroun et dans plusieurs pays voisins, selon les transporteurs
            configurés par l&apos;atelier.
          </p>
        </InfoSection>
        <InfoSection icon={Clock} title="Des délais affichés avant paiement">
          <p>
            Le délai total = fabrication de votre création + préparation par l&apos;atelier (1 à 2 jours
            ouvrés) + transport. Tous les délais sont affichés avant le paiement, à l&apos;étape livraison
            de votre commande.
          </p>
        </InfoSection>
        <InfoSection icon={Truck} title="Livraison offerte">
          {settings && settings.freeShippingThreshold > 0 ? (
            <p>
              La livraison est offerte au Bénin dès {formatXOF(settings.freeShippingThreshold)} d&apos;achat.
              L&apos;avantage s&apos;applique automatiquement dans le tunnel de commande.
            </p>
          ) : (
            <p>
              Le seuil de livraison offerte, lorsqu&apos;il est activé par l&apos;atelier,
              s&apos;applique automatiquement dans le tunnel de commande.
            </p>
          )}
        </InfoSection>
        <InfoSection icon={ShieldCheck} title="Des tarifs réels, aucune surprise">
          <p>
            Les tarifs et délais affichés lors de la commande proviennent de la configuration réelle de
            l&apos;atelier. Si votre destination n&apos;a pas encore de tarif configuré, le site vous
            propose de demander un devis de livraison — nous revenons vers vous rapidement.
          </p>
        </InfoSection>
        <InfoSection icon={PackageCheck} title="Suivi en ligne">
          <p>
            Une fois votre colis expédié, le numéro de suivi transporteur apparaît sur la page de suivi de
            votre commande, avec la chronologie complète de fabrication et de livraison.
          </p>
        </InfoSection>
      </div>
    )
  } else if (slug === 'retours') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Votre satisfaction est notre priorité. Les conditions de retour dépendent de la nature de votre
          achat : produit standard ou création personnalisée.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border p-4">
            <p className="flex items-center gap-2 font-semibold">
              <RotateCcw className="h-4 w-4 shrink-0 text-primary" />
              Produits standards
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Vous disposez de 7 jours après réception pour retourner un produit standard : celui-ci doit
              être non utilisé et dans son emballage d&apos;origine. Après vérification par
              l&apos;atelier, nous procédons à un échange ou à un remboursement.
            </p>
          </div>
          <div className="rounded-md border p-4">
            <p className="flex items-center gap-2 font-semibold">
              <Gem className="h-4 w-4 shrink-0 text-primary" />
              Créations personnalisées
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Les créations personnalisées ne sont ni reprises ni échangées, sauf défaut de fabrication ou
              erreur imputable à l&apos;atelier. En cas de défaut, nous proposons, après examen, une
              réparation, une refabrication ou un remboursement — des photos ou le retour du produit
              peuvent vous être demandés.
            </p>
          </div>
        </div>
        <InfoSection icon={ClipboardCheck} title="Procédure de retour">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Contactez-nous d&apos;abord en précisant votre numéro de commande (WhatsApp, e-mail ou page contact).</li>
            <li>Nous étudions votre demande et vous indiquons la marche à suivre.</li>
            <li>Après validation, le remboursement est effectué sous 7 à 14 jours ouvrés.</li>
          </ol>
        </InfoSection>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" asChild>
            <Link to="/info/contact">
              <MessageCircle className="h-4 w-4" />
              Contacter l&apos;atelier
            </Link>
          </Button>
          <Button variant="outline" className="h-11" asChild>
            <Link to="/suivi">
              <PackageCheck className="h-4 w-4" />
              Suivre ma commande
            </Link>
          </Button>
        </div>
      </div>
    )
  } else if (slug === 'cgv') {
    content = (
      <div className="space-y-6">
        <InfoSection icon={ClipboardCheck} title="Objet">
          <p>
            Les présentes conditions générales régissent les ventes réalisées sur le site Alixco Luxe,
            boutique artisanale en ligne. Toute commande passée sur le site implique leur acceptation.
          </p>
        </InfoSection>
        <InfoSection icon={ShoppingBag} title="Commandes">
          <p>
            Les commandes sont validées à l&apos;issue du tunnel de commande : panier, coordonnées,
            livraison et paiement. Les choix de personnalisation effectués dans le configurateur sont
            conservés et joints à votre commande.
          </p>
        </InfoSection>
        <InfoSection icon={FileWarning} title="Prix">
          <p>
            Les prix sont indiqués en francs CFA (FCFA), toutes taxes comprises (TTC), hors frais de
            livraison affichés avant la validation finale de la commande.
          </p>
        </InfoSection>
        <InfoSection icon={ShieldCheck} title="Paiement">
          <p>
            Selon l&apos;activation par l&apos;atelier : Mobile Money, virement bancaire ou carte
            bancaire. Une commande n&apos;est jamais marquée payée sans confirmation effective du
            paiement par l&apos;atelier.
          </p>
        </InfoSection>
        <InfoSection icon={Sparkles} title="Personnalisation">
          <p>
            L&apos;aperçu affiché dans le configurateur est indicatif. Pour les créations complexes,
            l&apos;atelier envoie une maquette à valider avant fabrication. Une fois la fabrication
            lancée, la personnalisation ne peut plus être modifiée.
          </p>
        </InfoSection>
        <InfoSection icon={Clock} title="Fabrication & livraison">
          <p>
            Les délais de fabrication et de transport sont estimés et affichés avant le paiement. Ils
            courent à compter de la confirmation effective du paiement par l&apos;atelier.
          </p>
        </InfoSection>
        <InfoSection icon={RotateCcw} title="Retours">
          <p>
            Les conditions détaillées figurent sur la{' '}
            <Link to="/info/retours" className="font-medium text-primary underline-offset-2 hover:underline">
              page Retours et garanties
            </Link>
            .
          </p>
        </InfoSection>
        <InfoSection icon={Lock} title="Confidentialité">
          <p>
            Le traitement de vos données personnelles est décrit sur la{' '}
            <Link to="/info/confidentialite" className="font-medium text-primary underline-offset-2 hover:underline">
              page Confidentialité
            </Link>
            .
          </p>
        </InfoSection>
        <InfoSection icon={MessageCircle} title="Litiges">
          <p>
            En cas de litige, contactez-nous d&apos;abord : nous cherchons toujours une solution amiable.
            Le droit applicable est celui des marchés desservis par l&apos;atelier.
          </p>
        </InfoSection>
      </div>
    )
  } else if (slug === 'confidentialite') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Nous recueillons le strict nécessaire pour traiter vos commandes et vous servir correctement.
          Voici, en toute transparence, ce que nous faisons de vos données.
        </p>
        <InfoSection icon={Database} title="Données collectées">
          <p>
            Identité (nom), coordonnées (téléphone, e-mail), adresses de livraison, historique de
            commandes, préférences de personnalisation et fichiers importés (photos d&apos;inspiration).
          </p>
        </InfoSection>
        <InfoSection icon={ClipboardCheck} title="Finalités">
          <p>
            Traitement des commandes, fabrication de vos créations, livraison, service client et suivi.
            La newsletter est envoyée uniquement avec votre consentement explicite.
          </p>
        </InfoSection>
        <InfoSection icon={ShieldCheck} title="Pas de vente de données">
          <p>
            Vos données ne sont jamais vendues ni cédées à des tiers à des fins commerciales. Elles ne
            servent qu&apos;au fonctionnement de la boutique et à la relation client.
          </p>
        </InfoSection>
        <InfoSection icon={Clock} title="Conservation limitée">
          <p>
            Vos données sont conservées pour une durée limitée, le temps de traiter vos commandes et
            d&apos;assurer le service client, puis supprimées ou anonymisées.
          </p>
        </InfoSection>
        <InfoSection icon={Lock} title="Sécurité">
          <p>
            Les mots de passe sont hachés et jamais stockés en clair ; les échanges avec le site sont
            sécurisés. Les fichiers importés ne sont accessibles que pour la réalisation de vos créations.
          </p>
        </InfoSection>
        <InfoSection icon={Lock} title="Cookies techniques uniquement">
          <p>
            Seuls des cookies techniques sont utilisés (panier, session de connexion). Aucun cookie
            publicitaire ni traceur tiers.
          </p>
        </InfoSection>
        <InfoSection icon={UserCheck} title="Vos droits">
          <p>
            Vous disposez de droits d&apos;accès, de rectification et de suppression de vos données. Pour
            les exercer, contactez-nous
            {settings?.contactEmail ? (
              <>
                {' '}à{' '}
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {settings.contactEmail}
                </a>
              </>
            ) : (
              <> depuis la{' '}
                <Link to="/info/contact" className="font-medium text-primary underline-offset-2 hover:underline">
                  page contact
                </Link>
              </>
            )}
            .
          </p>
        </InfoSection>
      </div>
    )
  } else if (slug === 'entretien') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Vos créations Alixco Luxe sont faites pour durer. Quelques gestes simples préservent leur
          éclat, matière par matière.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {CARE_GUIDE.map(({ icon: Icon, title, tips }) => (
            <Card key={title} className="h-full">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent">
                    <Icon className="h-5 w-5 text-primary" />
                  </span>
                  <p className="font-semibold">{title}</p>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {tips.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      {t}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="rounded-md border border-gold bg-accent p-4 text-sm text-accent-foreground">
          Un doute sur l&apos;entretien d&apos;une pièce ? Écrivez-nous : nous vous donnons le conseil
          adapté à sa matière et à sa finition.
        </div>
      </div>
    )
  } else if (slug === 'personnalisation') {
    content = (
      <div className="space-y-6">
        <p className="leading-relaxed">
          Personnaliser chez Alixco Luxe, c'est voir votre idée prendre forme avant même de commander.
          Le processus se déroule en cinq étapes, de la sélection à la livraison suivie.
        </p>
        <ol className="space-y-3">
          {CUSTOM_STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-4 rounded-md border bg-secondary/40 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold">
                  {i + 1}. {title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="rounded-md border border-gold bg-accent p-4">
          <p className="flex items-start gap-2 text-sm font-semibold text-accent-foreground">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            À savoir, en toute honnêteté
          </p>
          <p className="mt-2 text-sm leading-relaxed text-accent-foreground">
            L&apos;aperçu est une simulation indicative : il ne garantit pas exactement le rendu
            physique final. Pour les créations complexes, l&apos;atelier envoie une maquette à valider
            avant fabrication.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="h-11" asChild>
            <Link to="/catalogue?custom=1">
              <SlidersHorizontal className="h-4 w-4" />
              Voir les créations personnalisables
            </Link>
          </Button>
          <Button variant="outline" className="h-11" asChild>
            <Link to="/sur-mesure">
              <Sparkles className="h-4 w-4" />
              Créons ensemble votre idée
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>

      {/* Bandeau titre + fil d'ariane */}
      <section className="bg-noir text-ivory">
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 text-xs text-ivory/60">
            <Link to="/" className="transition-colors hover:text-ivory">
              Accueil
            </Link>
            <span aria-hidden>/</span>
            <span className="text-ivory/90" aria-current="page">
              {pageTitle}
            </span>
          </nav>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.25em] text-gold">{pageOverline}</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{pageTitle}</h1>
        </div>
      </section>

      {/* Contenu */}
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:pb-12">
        <Card>
          <CardContent className="p-6 sm:p-8">{content}</CardContent>
        </Card>

        {/* CTA contextuels */}
        {slug === 'a-propos' && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button className="h-11" asChild>
              <Link to="/catalogue">
                <ShoppingBag className="h-4 w-4" />
                Découvrir le catalogue
              </Link>
            </Button>
            <Button variant="outline" className="h-11" asChild>
              <Link to="/sur-mesure">
                <Sparkles className="h-4 w-4" />
                Créons ensemble votre idée
              </Link>
            </Button>
          </div>
        )}
        {slug === 'livraison' && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button className="h-11" asChild>
              <Link to="/suivi">
                <PackageCheck className="h-4 w-4" />
                Suivre ma commande
              </Link>
            </Button>
            <Button variant="outline" className="h-11" asChild>
              <Link to="/info/contact">
                <MessageCircle className="h-4 w-4" />
                Poser une question
              </Link>
            </Button>
          </div>
        )}
        {slug === 'entretien' && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button className="h-11" asChild>
              <Link to="/catalogue">
                <ShoppingBag className="h-4 w-4" />
                Découvrir le catalogue
              </Link>
            </Button>
            <Button variant="outline" className="h-11" asChild>
              <Link to="/info/contact">
                <MessageCircle className="h-4 w-4" />
                Demander un conseil
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
