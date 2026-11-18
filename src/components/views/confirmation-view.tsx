'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF, delayLabel, formatDate } from '@/lib/format'
import { DELIVERY_MODES, PAYMENT_STATUS, PAYMENT_METHODS } from '@/lib/constants'
import { CustomizationSummary } from '@/components/shop/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Mail,
  Store,
  Eye,
  Package,
  MapPin,
  Banknote,
  ShieldCheck,
} from 'lucide-react'
import type { OrderDTO, SettingsDTO } from '@/lib/types'

export function ConfirmationView({ orderNumber }: { orderNumber: string }) {
  const hydrated = useHydrated()
  const [order, setOrder] = useState<OrderDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [inlineError, setInlineError] = useState('')
  const [contactInput, setContactInput] = useState('')
  const [checking, setChecking] = useState(false)
  const [settings, setSettings] = useState<SettingsDTO | null>(null)

  const fetchOrder = useCallback(async (number: string, contact: string): Promise<boolean> => {
    if (!number || !contact) {
      setInlineError('Veuillez saisir le téléphone ou l\'e-mail utilisé pour la commande.')
      return false
    }
    setChecking(true)
    setInlineError('')
    try {
      const d = await api.get<{ order: OrderDTO }>(
        `/api/orders/track?number=${encodeURIComponent(number)}&contact=${encodeURIComponent(contact)}`
      )
      setOrder(d.order)
      setLoading(false)
      return true
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Impossible de récupérer la commande.'
      setInlineError(msg)
      toast.error(msg)
      setLoading(false)
      return false
    } finally {
      setChecking(false)
    }
  }, [])

  /* Au montage : réglages boutique + récupération du contact de la dernière commande. */
  useEffect(() => {
    let cancelled = false
    api
      .get<{ settings: SettingsDTO }>('/api/settings')
      .then((d) => {
        if (!cancelled) setSettings(d.settings)
      })
      .catch(() => {})
    Promise.resolve().then(() => {
      if (cancelled) return
      let savedContact = ''
      try {
        const raw = localStorage.getItem('alixco_last_order')
        if (raw) {
          const saved = JSON.parse(raw) as { number?: string; contact?: string }
          if (saved.contact) savedContact = saved.contact
        }
      } catch {
        /* localStorage indisponible : on ignore */
      }
      if (savedContact) {
        void fetchOrder(orderNumber, savedContact)
      } else {
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [orderNumber, fetchOrder])

  function copyNumber() {
    if (!order) return
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(order.number)
        .then(() => toast.success('Numéro de commande copié !'))
        .catch(() => toast.error('Copie impossible sur ce navigateur.'))
    } else {
      toast.error('Copie impossible sur ce navigateur.')
    }
  }

  if (!hydrated || loading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <Skeleton className="mx-auto h-14 w-14 rounded-full" />
        <Skeleton className="mx-auto h-9 w-80" />
        <Skeleton className="h-36 w-full rounded-lg" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  /* Pas de contact connu : demander téléphone ou e-mail. */
  if (!order) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-14 sm:px-6">
        <Card>
          <CardContent className="p-6 text-center">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Eye className="h-6 w-6 text-primary" />
            </span>
            <h1 className="font-display text-xl font-semibold">Afficher votre commande</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Pour consulter la commande <strong>{orderNumber}</strong>, saisissez le téléphone ou
              l&apos;e-mail utilisé lors de votre achat.
            </p>
            <form
              className="mt-5 space-y-3 text-left"
              onSubmit={(e) => {
                e.preventDefault()
                void fetchOrder(orderNumber, contactInput.trim())
              }}
            >
              <div>
                <Label htmlFor="conf-contact">Téléphone ou e-mail de la commande</Label>
                <Input
                  id="conf-contact"
                  className="mt-1.5 h-11"
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  placeholder="Ex. +229 97 00 00 00 ou vous@email.com"
                  autoComplete="email"
                />
              </div>
              {inlineError ? (
                <p className="text-sm text-destructive" role="alert">
                  {inlineError}
                </p>
              ) : null}
              <Button type="submit" className="h-11 w-full" disabled={checking || !contactInput.trim()}>
                {checking ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Eye className="mr-2 h-4 w-4" />
                )}
                Afficher ma commande
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  const articlesSubtotal = order.subtotal - order.customizationTotal
  const paymentLabel = PAYMENT_METHODS[order.paymentMethod]?.label || order.paymentMethod
  const paymentMeta = PAYMENT_STATUS[order.paymentStatus]
  const waDigits = (settings?.whatsappNumber || '').replace(/[^0-9]/g, '')

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">

      {/* En-tête */}
      <div className="flex flex-col items-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-8 w-8 text-emerald-700" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
          Merci ! Votre commande est enregistrée.
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          L&apos;atelier Alixco Luxe prend soin de votre création dès maintenant. Conservez précieusement
          votre numéro de commande.
        </p>
      </div>

      {/* Numéro de commande */}
      <div className="mt-6 rounded-lg border-2 border-dashed border-primary/60 bg-accent/40 p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Numéro de commande
        </p>
        <div className="mt-2 flex items-center justify-center gap-3">
          <p className="font-display text-2xl font-bold tracking-wide text-primary sm:text-3xl">
            {order.number}
          </p>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={copyNumber}
            aria-label="Copier le numéro de commande"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Badge className={`border ${paymentMeta?.color || PAYMENT_STATUS.en_attente.color}`}>
            {paymentMeta?.label || PAYMENT_STATUS.en_attente.label}
          </Badge>
          <Badge variant="outline" className="bg-background">
            Commandée le {formatDate(order.createdAt)}
          </Badge>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* Articles */}
        <Card>
          <CardContent className="p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Package className="h-5 w-5 text-primary" />
              Vos articles
            </h2>
            <div className="mt-4 space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 rounded-md border p-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-secondary">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={`Photo de ${item.name}`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">{item.name}</p>
                      <p className="font-bold text-primary">{formatXOF(item.lineTotal)}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">Quantité : {item.quantity}</p>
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

        {/* Livraison */}
        <Card>
          <CardContent className="p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <MapPin className="h-5 w-5 text-primary" />
              Livraison
            </h2>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Mode</dt>
                <dd className="font-medium">
                  {DELIVERY_MODES[order.deliveryMode] || order.deliveryMode}
                </dd>
              </div>
              {order.shippingLabel ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Transporteur</dt>
                  <dd className="font-medium">{order.shippingLabel}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Fabrication</dt>
                <dd>
                  {order.fabricationDays} jour{order.fabricationDays > 1 ? 's' : ''} (estimé)
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Transport</dt>
                <dd>{delayLabel(order.shippingDaysMin, order.shippingDaysMax)}</dd>
              </div>
              <Separator className="my-3" />
            </dl>
            <div className="rounded-md border bg-secondary/50 p-3 text-sm">
              <p className="font-semibold">{order.customerName}</p>
              <p className="text-muted-foreground">{order.customerPhone}</p>
              {order.customerEmail ? (
                <p className="text-muted-foreground">{order.customerEmail}</p>
              ) : null}
              <p className="mt-1.5">
                {[order.street, order.quarter, order.commune, order.city, order.country]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {order.deliveryInstructions ? (
                <p className="mt-1.5 text-xs italic text-muted-foreground">
                  Instructions : {order.deliveryInstructions}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Montants */}
        <Card>
          <CardContent className="p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Banknote className="h-5 w-5 text-primary" />
              Détail des montants
            </h2>
            <div className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Sous-total articles</span>
                <span>{formatXOF(articlesSubtotal)}</span>
              </div>
              {order.customizationTotal > 0 ? (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Personnalisation</span>
                  <span>{formatXOF(order.customizationTotal)}</span>
                </div>
              ) : null}
              {order.discount > 0 ? (
                <div className="flex justify-between gap-2 font-medium text-emerald-700">
                  <span>Remise {order.promoCode ? `(${order.promoCode})` : ''}</span>
                  <span>-{formatXOF(order.discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Livraison</span>
                <span>{order.shippingPrice === 0 ? 'Offerte' : formatXOF(order.shippingPrice)}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between gap-2 text-base font-bold">
                <span>TOTAL</span>
                <span className="text-primary">{formatXOF(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Paiement */}
        <Card>
          <CardContent className="p-5">
            <h2 className="font-display text-lg font-semibold">Paiement — {paymentLabel}</h2>
            {order.paymentMethod === 'mobile_money' ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {settings?.mobileMoneyInfo ||
                  'Les instructions Mobile Money (MTN MoMo / Moov Money) vous seront envoyées par e-mail et WhatsApp.'}
              </p>
            ) : order.paymentMethod === 'bank_transfer' ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {settings?.bankTransferInfo ||
                  'Les coordonnées bancaires vous seront communiquées par e-mail pour effectuer le virement.'}
              </p>
            ) : order.paymentMethod === 'cod' ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Préparez le montant exact en espèces : le paiement se fait à la réception de votre
                colis.
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                L&apos;atelier vous enverra un lien de paiement sécurisé par e-mail.
              </p>
            )}
            {waDigits ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Une confirmation est possible via WhatsApp au {settings?.whatsappNumber}.
              </p>
            ) : null}
            <Alert className="mt-4 border-amber-300 bg-amber-50 text-amber-900">
              <ShieldCheck className="h-4 w-4" />
              <AlertTitle>Statut du paiement</AlertTitle>
              <AlertDescription>
                Votre commande est enregistrée avec le statut « Paiement en attente » ; elle ne sera
                marquée comme payée qu&apos;après confirmation effective par l&apos;atelier.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* Suivi */}
      <Alert className="mt-6 border-primary/40 bg-accent/40">
        <CheckCircle2 className="h-4 w-4 text-primary" />
        <AlertDescription>
          Les étapes de fabrication et d&apos;expédition seront visibles dans le suivi et votre espace
          client.
        </AlertDescription>
      </Alert>

      {/* Actions */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild className="h-11 sm:flex-1">
          <Link to={`/suivi?number=${encodeURIComponent(order.number)}`}>Suivre ma commande</Link>
        </Button>
        {waDigits ? (
          <Button asChild variant="outline" className="h-11 sm:flex-1">
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Bonjour, je viens de passer la commande ${order.number}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              WhatsApp
            </a>
          </Button>
        ) : (
          <Button asChild variant="outline" className="h-11 sm:flex-1">
            <Link to="/info/contact">
              <Mail className="mr-2 h-4 w-4" />
              Nous écrire
            </Link>
          </Button>
        )}
        <Button asChild variant="ghost" className="h-11 sm:flex-1">
          <Link to="/">
            <Store className="mr-2 h-4 w-4" />
            Retour à la boutique
          </Link>
        </Button>
      </div>
    </div>
  )
}
