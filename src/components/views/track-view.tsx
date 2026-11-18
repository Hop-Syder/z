'use client'

/* Vue « Suivre ma commande » — recherche publique par numéro + contact (téléphone ou e-mail). */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF, formatDate, delayLabel } from '@/lib/format'
import { PAYMENT_METHODS, PAYMENT_STATUS, DELIVERY_MODES } from '@/lib/constants'
import { StatusBadge, CustomizationSummary } from '@/components/shop/status-badge'
import { OrderTimeline } from '@/components/shop/order-timeline'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Search,
  Loader2,
  MessageCircle,
  Mail,
  PackageSearch,
  Clock,
  Hammer,
  Truck,
  UserCheck,
  Package,
  MapPin,
  HandCoins,
} from 'lucide-react'
import type { OrderDTO, SettingsDTO } from '@/lib/types'

type TrackResponse = { order: OrderDTO }
type SettingsResponse = { settings: SettingsDTO }

function PaymentBadge({ status }: { status: string }) {
  const meta = PAYMENT_STATUS[status]
  if (!meta) {
    return (
      <span className="inline-flex items-center rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-semibold">
        {status}
      </span>
    )
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
      {meta.label}
    </span>
  )
}

/** Résultat complet : en-tête, actions attendues, délais, articles, adresse, totaux, chronologie, contact. */
function TrackResult({ order, settings }: { order: OrderDTO; settings: SettingsDTO | null }) {
  const waDigits = (settings?.whatsappNumber || '').replace(/[^0-9]/g, '')
  const paymentLabel = PAYMENT_METHODS[order.paymentMethod]?.label || ''
  const deliveryLabel = DELIVERY_MODES[order.deliveryMode] || order.deliveryMode
  const addressLine = [order.quarter, order.street, order.commune, order.city, order.country]
    .filter(Boolean)
    .join(', ')
  const totalDays = order.fabricationDays + 2 + order.shippingDaysMax

  return (
    <div className="mt-8 space-y-4">
      {/* En-tête commande */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Commande</p>
              <p className="mt-1 font-display text-2xl font-bold tracking-wide">{order.number}</p>
              <p className="mt-1 text-sm text-muted-foreground">Passée le {formatDate(order.createdAt)}</p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <StatusBadge status={order.status} />
              <PaymentBadge status={order.paymentStatus} />
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Client : {order.customerName} · {order.customerPhone}
            {order.customerEmail ? ` · ${order.customerEmail}` : ''}
          </p>
        </CardContent>
      </Card>

      {/* Actions attendues */}
      {order.status === 'paiement_attente' && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <HandCoins className="h-4 w-4" />
          <AlertTitle>Action attendue</AlertTitle>
          <AlertDescription>
            Finalisez votre paiement — instructions envoyées par e-mail, ou contactez-nous.
          </AlertDescription>
        </Alert>
      )}
      {(order.status === 'attente_validation_client' || order.status === 'personnalisation_a_valider') && (
        <Alert className="border-orange-300 bg-orange-50 text-orange-900">
          <UserCheck className="h-4 w-4" />
          <AlertTitle>Maquette à valider</AlertTitle>
          <AlertDescription>
            L&apos;atelier vous a envoyé une maquette à valider — confirmez via WhatsApp ou e-mail pour
            lancer la fabrication.
          </AlertDescription>
        </Alert>
      )}
      {order.trackingNumber && (
        <Alert className="border-gold/60 bg-accent text-accent-foreground">
          <Package className="h-4 w-4" />
          <AlertTitle>Colis expédié</AlertTitle>
          <AlertDescription>
            Numéro de suivi transporteur : <span className="font-mono font-bold">{order.trackingNumber}</span>
          </AlertDescription>
        </Alert>
      )}

      {/* Délais */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Délais</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md bg-secondary p-3">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Hammer className="h-3.5 w-3.5 text-primary" /> Fabrication
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {order.fabricationDays > 0 ? `${order.fabricationDays} j` : '—'}
              </dd>
            </div>
            <div className="rounded-md bg-secondary p-3">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Truck className="h-3.5 w-3.5 text-primary" /> Transport
              </dt>
              <dd className="mt-1 text-sm font-semibold">
                {delayLabel(order.shippingDaysMin, order.shippingDaysMax)}
              </dd>
            </div>
            <div className="rounded-md bg-secondary p-3">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" /> Total estimé
              </dt>
              <dd className="mt-1 text-sm font-semibold text-primary">{totalDays} j environ</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Total estimé = fabrication + préparation (1 à 2 jours) + transport. Estimation indicative.
          </p>
        </CardContent>
      </Card>

      {/* Articles */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Vos articles</h2>
          <div className="mt-4 space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-secondary">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold">{item.name}</p>
                    <p className="font-bold text-primary">{formatXOF(item.lineTotal)}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Quantité : {item.quantity} · Prix unitaire :{' '}
                    {formatXOF(item.unitBasePrice + item.unitVariantPrice + item.unitCustomizationPrice)}
                  </p>
                  <div className="mt-2">
                    <CustomizationSummary
                      compact
                      variantSelections={item.variantSelections}
                      optionAnswers={item.optionAnswers}
                      optionLabels={item.optionLabels}
                      variantLabels={item.variantLabels}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Livraison + totaux */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Livraison et montants</h2>
          <div className="mt-3 flex items-start gap-2 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold">
                {deliveryLabel}
                {order.shippingLabel ? ` — ${order.shippingLabel}` : ''}
              </p>
              {addressLine && <p className="text-muted-foreground">{addressLine}</p>}
              {order.deliveryInstructions && (
                <p className="mt-1 italic text-muted-foreground">
                  Instructions : « {order.deliveryInstructions} »
                </p>
              )}
            </div>
          </div>
          {paymentLabel && (
            <p className="mt-3 text-sm text-muted-foreground">
              Mode de paiement : <span className="font-medium text-foreground">{paymentLabel}</span>
            </p>
          )}
          <Separator className="my-4" />
          <dl className="space-y-2 text-sm">
            {order.customizationTotal > 0 ? (
              <>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Sous-total articles</dt>
                  <dd>{formatXOF(order.subtotal - order.customizationTotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Personnalisation</dt>
                  <dd>{formatXOF(order.customizationTotal)}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Sous-total</dt>
                <dd>{formatXOF(order.subtotal)}</dd>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Remise {order.promoCode ? `(${order.promoCode})` : ''}</dt>
                <dd>- {formatXOF(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Livraison</dt>
              <dd>{order.shippingPrice === 0 ? 'Gratuite' : formatXOF(order.shippingPrice)}</dd>
            </div>
            <Separator className="my-2" />
            <div className="flex items-baseline justify-between">
              <dt className="font-display text-base font-semibold">Total</dt>
              <dd className="font-display text-xl font-bold text-primary">{formatXOF(order.total)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Chronologie */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Chronologie</h2>
          <div className="mt-4">
            <OrderTimeline events={order.events} currentStatus={order.status} />
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {waDigits ? (
          <Button variant="outline" className="h-11" asChild>
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Bonjour Alixco Luxe, je souhaite des informations sur ma commande ${order.number}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" />
              Poser une question via WhatsApp
            </a>
          </Button>
        ) : settings?.contactEmail ? (
          <Button variant="outline" className="h-11" asChild>
            <a
              href={`mailto:${settings.contactEmail}?subject=${encodeURIComponent(
                `Suivi commande ${order.number}`
              )}`}
            >
              <Mail className="h-4 w-4" />
              Nous écrire par e-mail
            </a>
          </Button>
        ) : null}
        <Button variant="ghost" className="h-11" asChild>
          <Link to="/compte">Mon espace client</Link>
        </Button>
      </div>
    </div>
  )
}

export function TrackView({ initialNumber }: { initialNumber?: string }) {
  const hydrated = useHydrated()
  const initial = initialNumber || ''
  const [lastInitial, setLastInitial] = useState(initial)
  const [numberInput, setNumberInput] = useState(initial)
  const [contactInput, setContactInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [inlineError, setInlineError] = useState('')
  const [order, setOrder] = useState<OrderDTO | null>(null)
  const [settings, setSettings] = useState<SettingsDTO | null>(null)

  /* Ajustement d'état pendant le rendu si la prop change (navigation /suivi?number=…). */
  if (initial !== lastInitial) {
    setLastInitial(initial)
    setNumberInput(initial)
    setOrder(null)
    setInlineError('')
  }

  /* Recherche automatique : numéro fourni + contact mémorisé localement lors d'une recherche précédente. */
  useEffect(() => {
    if (!hydrated || !initial) return
    let contact = ''
    try {
      const raw = window.localStorage.getItem('alixco_last_order')
      if (raw) {
        const parsed = JSON.parse(raw) as { contact?: string }
        contact = (parsed.contact || '').trim()
      }
    } catch {
      contact = '' /* localStorage indisponible ou corrompu */
    }
    if (!contact) return
    api
      .get<TrackResponse>(
        `/api/orders/track?number=${encodeURIComponent(initial)}&contact=${encodeURIComponent(contact)}`
      )
      .then((res) => setOrder(res.order))
      .catch(() => {
        /* recherche silencieuse : le formulaire reste affiché */
      })
  }, [hydrated, initial])

  useEffect(() => {
    api
      .get<SettingsResponse>('/api/settings')
      .then((res) => setSettings(res.settings))
      .catch(() => {
        /* sans réglages : boutons de contact limités */
      })
  }, [])

  const search = async (e: React.FormEvent) => {
    e.preventDefault()
    const number = numberInput.trim().toUpperCase()
    const contact = contactInput.trim()
    if (!number || !contact) {
      const msg = 'Veuillez saisir votre numéro de commande et le téléphone ou l’e-mail utilisés lors de la commande.'
      setInlineError(msg)
      toast.error(msg)
      return
    }
    setLoading(true)
    setInlineError('')
    try {
      const res = await api.get<TrackResponse>(
        `/api/orders/track?number=${encodeURIComponent(number)}&contact=${encodeURIComponent(contact)}`
      )
      setOrder(res.order)
      try {
        window.localStorage.setItem('alixco_last_order', JSON.stringify({ number, contact }))
      } catch {
        /* localStorage indisponible : la recherche manuelle reste fonctionnelle */
      }
      toast.success(`Commande ${number} trouvée.`)
    } catch (err) {
      setOrder(null)
      const msg = err instanceof ApiError ? err.message : 'Recherche impossible. Veuillez réessayer.'
      setInlineError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <header className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Suivi en ligne</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Suivre ma commande</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
          Saisissez votre numéro de commande et le téléphone ou l&apos;e-mail utilisés lors de la commande.
        </p>
      </header>

      {/* Formulaire de recherche */}
      <Card className="mx-auto mt-8 w-full max-w-xl">
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={search} className="space-y-4" aria-label="Recherche de commande">
            <div>
              <Label htmlFor="tr-number">Numéro de commande</Label>
              <Input
                id="tr-number"
                className="mt-1 font-mono uppercase"
                value={numberInput}
                onChange={(e) => setNumberInput(e.target.value)}
                placeholder="ALX-260214-A1B2C3"
                autoComplete="off"
              />
            </div>
            <div>
              <Label htmlFor="tr-contact">Téléphone ou e-mail utilisé lors de la commande</Label>
              <Input
                id="tr-contact"
                className="mt-1"
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                placeholder="+229 01 02 03 04 05 ou vous@exemple.com"
                autoComplete="off"
              />
            </div>
            {inlineError && (
              <Alert variant="destructive" role="alert">
                <AlertTitle>Recherche impossible</AlertTitle>
                <AlertDescription>{inlineError}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Suivre
            </Button>
          </form>
        </CardContent>
      </Card>

      {!order && (
        <Card className="mx-auto mt-4 w-full max-w-xl border-dashed">
          <CardContent className="flex items-start gap-3 p-5">
            <PackageSearch className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="text-sm leading-relaxed text-muted-foreground">
              <p className="font-semibold text-foreground">Où trouver mon numéro ?</p>
              <p className="mt-1">
                Il figure sur votre page de confirmation, dans les e-mails de l&apos;atelier et dans votre
                espace client (rubrique Mes commandes) si vous étiez connecté(e) au moment de la commande.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {order && <TrackResult order={order} settings={settings} />}
    </div>
  )
}
