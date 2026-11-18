'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { useCart } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF, delayLabel } from '@/lib/format'
import { PAYMENT_METHODS, DELIVERY_MODES, COUNTRIES } from '@/lib/constants'
import { EmptyState } from '@/components/shop/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ShoppingBag,
  Check,
  ChevronRight,
  Loader2,
  User,
  LogIn,
  MapPin,
  Truck,
  CreditCard,
  Tag,
  Clock,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { QuoteResponse, QuoteItem, AccountDTO, SettingsDTO } from '@/lib/types'

type GuestMode = 'guest' | 'account'

/** QuoteResponse enrichi des champs renvoyés par l'API (livraison offerte / message). */
type QuoteResponseFull = QuoteResponse & {
  freeShippingApplied?: boolean
  shippingMessage?: string
}

type CheckoutForm = {
  guestMode: GuestMode
  customerName: string
  customerEmail: string
  customerPhone: string
  country: string
  city: string
  commune: string
  quarter: string
  street: string
  deliveryInstructions: string
  promoCode: string
  paymentMethod: string
  shippingRateId: string
  appliedPromo: string
}

const STEPS: { n: number; label: string; icon: LucideIcon }[] = [
  { n: 1, label: 'Identification', icon: User },
  { n: 2, label: 'Coordonnées', icon: MapPin },
  { n: 3, label: 'Livraison', icon: Truck },
  { n: 4, label: 'Paiement', icon: CreditCard },
]

function emailValid(v: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)
}

export function CheckoutView() {
  const hydrated = useHydrated()
  const items = useCart((s) => s.items)
  const cartClear = useCart((s) => s.clear)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState<CheckoutForm>({
    guestMode: 'guest',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    country: 'Bénin',
    city: '',
    commune: '',
    quarter: '',
    street: '',
    deliveryInstructions: '',
    promoCode: '',
    paymentMethod: 'mobile_money',
    shippingRateId: '',
    appliedPromo: '',
  })
  const [quote, setQuote] = useState<QuoteResponseFull | null>(null)
  const [loadingQuote, setLoadingQuote] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [account, setAccount] = useState<AccountDTO | null>(null)
  const [settings, setSettings] = useState<SettingsDTO | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [authLoading, setAuthLoading] = useState(false)
  const [promoLoading, setPromoLoading] = useState(false)

  /* Références synchrones pour les callbacks (évitent les closures périmées). */
  const itemsRef = useRef(items)
  itemsRef.current = items
  const formRef = useRef(form)
  formRef.current = form

  const loadQuote = useCallback(
    async (overrides?: Partial<Pick<CheckoutForm, 'promoCode' | 'country' | 'city' | 'shippingRateId'>>) => {
      const f = formRef.current
      const payloadItems: QuoteItem[] = itemsRef.current.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        variantSelections: i.variantSelections,
        optionAnswers: i.optionAnswers,
        color: i.color,
      }))
      if (!payloadItems.length) return
      setLoadingQuote(true)
      try {
        const q = await api.post<QuoteResponseFull>('/api/orders/quote', {
          items: payloadItems,
          promoCode: overrides?.promoCode ?? f.appliedPromo,
          country: overrides?.country ?? f.country,
          city: overrides?.city ?? f.city,
          shippingRateId: overrides?.shippingRateId ?? f.shippingRateId,
        })
        setQuote(q)
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : 'Impossible de calculer le récapitulatif.'
        )
      } finally {
        setLoadingQuote(false)
      }
    },
    []
  )

  const applyAccount = useCallback((acc: AccountDTO) => {
    setAccount(acc)
    setForm((p) => ({
      ...p,
      guestMode: 'account',
      customerName: acc.name || p.customerName,
      customerEmail: acc.email || p.customerEmail,
      customerPhone: acc.phone || p.customerPhone,
    }))
  }, [])

  /* Chargement initial : devis, réglages boutique, compte éventuel et dernier contact utilisé. */
  useEffect(() => {
    let cancelled = false
    void loadQuote()
    api
      .get<{ settings: SettingsDTO }>('/api/settings')
      .then((d) => {
        if (cancelled) return
        setSettings(d.settings)
        setForm((p) =>
          p.paymentMethod === 'card' && !d.settings.cardsEnabled
            ? { ...p, paymentMethod: 'mobile_money' }
            : p
        )
      })
      .catch(() => {})
    api
      .get<{ account: AccountDTO | null }>('/api/auth/me')
      .then((d) => {
        if (cancelled) return
        const acc = d.account
        if (acc) applyAccount(acc)
      })
      .catch(() => {})
    Promise.resolve().then(() => {
      if (cancelled) return
      try {
        const raw = localStorage.getItem('alixco_last_order')
        if (!raw) return
        const saved = JSON.parse(raw) as { number?: string; contact?: string }
        const contact = saved.contact || ''
        if (!contact) return
        setForm((p) => ({
          ...p,
          customerEmail: contact.includes('@') ? p.customerEmail || contact : p.customerEmail,
          customerPhone: contact.includes('@') ? p.customerPhone : p.customerPhone || contact,
        }))
      } catch {
        /* localStorage indisponible : on ignore */
      }
    })
    return () => {
      cancelled = true
    }
  }, [loadQuote, applyAccount])

  /* Changement de pays/ville pendant l'étape livraison : recalcul du devis. */
  const destRef = useRef({ country: 'Bénin', city: '' })
  useEffect(() => {
    if (step !== 3) {
      destRef.current = { country: form.country, city: form.city }
      return
    }
    if (destRef.current.country !== form.country || destRef.current.city !== form.city) {
      destRef.current = { country: form.country, city: form.city }
      Promise.resolve().then(() => setForm((p) => ({ ...p, shippingRateId: '' })))
      void loadQuote({ country: form.country, city: form.city, shippingRateId: '' })
    }
  }, [step, form.country, form.city, loadQuote])

  const selectedOption = quote?.shippingOptions.find((o) => o.id === form.shippingRateId) || null
  const errorItems = quote?.items.filter((i) => i.errors.length > 0) ?? []
  const hasQuoteErrors = errorItems.length > 0
  const articlesSubtotal = quote ? quote.totals.subtotal - quote.customizationTotal : 0

  const transportMin = selectedOption?.daysMin ?? 0
  const transportMax = selectedOption?.daysMax ?? 0
  const fabricationDays = quote?.fabricationDaysMax ?? 0
  const totalDaysMin = fabricationDays + 1 + transportMin
  const totalDaysMax = fabricationDays + 2 + transportMax

  function validateStep1(): string[] {
    const missing: string[] = []
    if (form.guestMode === 'guest') {
      if (!form.customerName.trim()) missing.push('Nom et prénom')
      if (!emailValid(form.customerEmail.trim())) missing.push('E-mail valide')
      if (!form.customerPhone.trim()) missing.push('Téléphone')
    } else if (!account) {
      missing.push('Connexion à votre compte (ou commandez en invité)')
    }
    return missing
  }

  function validateStep2(): string[] {
    const missing: string[] = []
    if (!form.country.trim()) missing.push('Pays')
    if (!form.city.trim()) missing.push('Ville')
    if (!form.quarter.trim()) missing.push('Quartier')
    if (!form.street.trim()) missing.push('Rue ou repère')
    return missing
  }

  function continueFromStep1() {
    const missing = validateStep1()
    if (missing.length) {
      toast.error(`Champs manquants ou invalides : ${missing.join(', ')}.`)
      return
    }
    setStep(2)
  }

  function continueFromStep2() {
    const missing = validateStep2()
    if (missing.length) {
      toast.error(`Champs manquants ou invalides : ${missing.join(', ')}.`)
      return
    }
    void (async () => {
      await loadQuote()
      setStep(3)
    })()
  }

  function continueFromStep3() {
    if (!quote) {
      toast.error('Le récapitulatif est en cours de calcul, veuillez patienter un instant.')
      return
    }
    if (!form.shippingRateId && quote.shippingOptions.length > 0) {
      toast.error('Choisissez un mode de livraison pour continuer.')
      return
    }
    setStep(4)
  }

  async function handleAuth(e?: React.FormEvent) {
    e?.preventDefault()
    const email = authForm.email.trim()
    const password = authForm.password
    if (authMode === 'register' && !authForm.name.trim()) {
      toast.error('Veuillez indiquer votre nom et prénom.')
      return
    }
    if (!email || !password) {
      toast.error('Veuillez saisir votre e-mail et votre mot de passe.')
      return
    }
    if (!emailValid(email)) {
      toast.error('Veuillez saisir une adresse e-mail valide.')
      return
    }
    if (authMode === 'register' && password.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    setAuthLoading(true)
    try {
      if (authMode === 'login') {
        await api.post('/api/auth/login', { email, password })
      } else {
        await api.post('/api/auth/register', {
          name: authForm.name.trim(),
          email,
          password,
          phone: authForm.phone.trim() || undefined,
        })
      }
      const me = await api.get<{ account: AccountDTO | null }>('/api/auth/me')
      const acc = me.account
      if (acc) {
        applyAccount(acc)
        toast.success(
          authMode === 'login'
            ? 'Connexion réussie : vos informations ont été préremplies.'
            : 'Compte créé avec succès. Bienvenue chez Alixco Luxe !'
        )
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Une erreur est survenue.')
    } finally {
      setAuthLoading(false)
    }
  }

  function applyAddress(a: AccountDTO['addresses'][number]) {
    setForm((p) => ({
      ...p,
      country: a.country || p.country,
      city: a.city,
      commune: a.commune,
      quarter: a.quarter,
      street: a.street,
      deliveryInstructions: a.instructions || '',
    }))
    toast.info('Adresse appliquée à votre commande.')
  }

  function selectShipping(id: string) {
    setForm((p) => ({ ...p, shippingRateId: id }))
    void loadQuote({ shippingRateId: id })
  }

  async function applyPromo() {
    const code = form.promoCode.trim().toUpperCase()
    if (!code) {
      toast.error('Veuillez saisir un code promotionnel.')
      return
    }
    if (!quote) {
      toast.error("Le récapitulatif n'est pas encore prêt.")
      return
    }
    setPromoLoading(true)
    try {
      const res = await api.post<{ valid: boolean; message: string }>('/api/promo/validate', {
        code,
        subtotal: quote.totals.subtotal,
      })
      toast.success(res.message || 'Code promotionnel appliqué.')
      setForm((p) => ({ ...p, appliedPromo: code }))
      await loadQuote({ promoCode: code })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Ce code promotionnel est invalide.')
    } finally {
      setPromoLoading(false)
    }
  }

  async function submitOrder() {
    if (!quote || hasQuoteErrors || quote.shippingNotAvailable) return
    const missing1 = validateStep1()
    const missing2 = validateStep2()
    if (missing1.length || missing2.length) {
      toast.error('Veuillez compléter les étapes précédentes du tunnel de commande.')
      setStep(missing1.length ? 1 : 2)
      return
    }
    if (!form.shippingRateId && quote.shippingOptions.length > 0) {
      toast.error('Choisissez un mode de livraison avant de confirmer.')
      setStep(3)
      return
    }
    setSubmitting(true)
    try {
      const payloadItems: QuoteItem[] = itemsRef.current.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        variantSelections: i.variantSelections,
        optionAnswers: i.optionAnswers,
        color: i.color,
      }))
      const res = await api.post<{ ok: boolean; number: string; message: string }>('/api/orders', {
        items: payloadItems,
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerEmail: form.customerEmail.trim(),
        country: form.country,
        city: form.city.trim(),
        commune: form.commune.trim(),
        quarter: form.quarter.trim(),
        street: form.street.trim(),
        deliveryInstructions: form.deliveryInstructions.trim(),
        deliveryMode: selectedOption?.mode || 'domicile',
        paymentMethod: form.paymentMethod,
        promoCode: form.appliedPromo,
        shippingRateId: form.shippingRateId,
      })
      cartClear()
      try {
        localStorage.setItem(
          'alixco_last_order',
          JSON.stringify({
            number: res.number,
            contact: form.customerEmail.trim() || form.customerPhone.trim(),
          })
        )
      } catch {
        /* localStorage indisponible : on ignore */
      }
      toast.success('Commande enregistrée !')
      window.location.hash = `/confirmation/${res.number}`
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Impossible d'enregistrer la commande. Veuillez réessayer."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="mt-4 h-12 w-full rounded-md" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-96 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          title="Votre panier est vide"
          description="Ajoutez une création à votre panier pour finaliser votre commande."
          actionLabel="Découvrir nos créations"
          actionTo="/catalogue"
        />
      </div>
    )
  }

  const shippingFreeLabel = quote?.freeShippingApplied ? 'Offerte' : 'Gratuit'

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">

      <h1 className="font-display text-2xl font-bold sm:text-3xl">Finaliser ma commande</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Paiement en FCFA, validé par l&apos;atelier après confirmation. Chaque étape est
        enregistrée en toute sécurité.
      </p>

      {/* Stepper */}
      <ol className="mt-6 flex items-center" aria-label="Étapes de la commande">
        {STEPS.map((s, idx) => {
          const Icon = s.icon
          const done = s.n < step
          const current = s.n === step
          return (
            <li key={s.n} className={`flex items-center ${idx < STEPS.length - 1 ? 'flex-1' : ''}`}>
              <button
                type="button"
                disabled={!done}
                onClick={() => setStep(s.n)}
                className="flex items-center gap-2 disabled:cursor-default"
                aria-current={current ? 'step' : undefined}
                aria-label={`Étape ${s.n} : ${s.label}${done ? ' (terminée)' : ''}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors ${
                    current
                      ? 'border-primary bg-primary text-primary-foreground'
                      : done
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-secondary text-muted-foreground'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : s.n}
                </span>
                <span
                  className={`hidden text-sm sm:block ${
                    current ? 'font-semibold text-foreground' : done ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {s.label}
                </span>
              </button>
              {idx < STEPS.length - 1 ? (
                <span
                  className={`mx-2 h-0.5 flex-1 rounded ${done ? 'bg-primary' : 'bg-border'}`}
                  aria-hidden
                />
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ------- Colonne étapes ------- */}
        <div className="min-w-0 space-y-6">
          {/* ÉTAPE 1 — Identification */}
          {step === 1 ? (
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-semibold">Identification</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choisissez comment vous identifier pour cette commande.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, guestMode: 'guest' }))}
                    aria-pressed={form.guestMode === 'guest'}
                    className={`flex items-start gap-3 rounded-md border p-4 text-left transition-colors ${
                      form.guestMode === 'guest'
                        ? 'border-primary bg-accent/60 ring-1 ring-primary'
                        : 'hover:border-primary/50'
                    }`}
                  >
                    <User className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <span>
                      <span className="block text-sm font-semibold">Commander en tant qu&apos;invité</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Rapide, sans mot de passe : vos coordonnées suffisent.
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, guestMode: 'account' }))}
                    aria-pressed={form.guestMode === 'account'}
                    className={`flex items-start gap-3 rounded-md border p-4 text-left transition-colors ${
                      form.guestMode === 'account'
                        ? 'border-primary bg-accent/60 ring-1 ring-primary'
                        : 'hover:border-primary/50'
                    }`}
                  >
                    <LogIn className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <span>
                      <span className="block text-sm font-semibold">Se connecter</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Retrouvez vos adresses et suivez vos commandes dans votre espace client.
                      </span>
                    </span>
                  </button>
                </div>

                {form.guestMode === 'guest' ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor="co-name">Nom et prénom</Label>
                      <Input
                        id="co-name"
                        className="mt-1.5 h-11"
                        value={form.customerName}
                        onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                        placeholder="Ex. Aïcha Kponou"
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="co-email">E-mail</Label>
                      <Input
                        id="co-email"
                        type="email"
                        className="mt-1.5 h-11"
                        value={form.customerEmail}
                        onChange={(e) => setForm((p) => ({ ...p, customerEmail: e.target.value }))}
                        placeholder="vous@email.com"
                        autoComplete="email"
                      />
                    </div>
                    <div>
                      <Label htmlFor="co-phone">Téléphone (WhatsApp si possible)</Label>
                      <Input
                        id="co-phone"
                        type="tel"
                        className="mt-1.5 h-11"
                        value={form.customerPhone}
                        onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                        placeholder="Ex. +229 97 00 00 00"
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                ) : account ? (
                  <div className="mt-5 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
                    Connecté en tant que <strong>{account.name}</strong> ({account.email}). Vos
                    adresses enregistrées seront disponibles à l&apos;étape suivante.
                  </div>
                ) : (
                  <form onSubmit={handleAuth} className="mt-5 space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <button
                        type="button"
                        className={`font-medium ${authMode === 'login' ? 'text-primary underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setAuthMode('login')}
                      >
                        J&apos;ai déjà un compte
                      </button>
                      <span className="text-muted-foreground">·</span>
                      <button
                        type="button"
                        className={`font-medium ${authMode === 'register' ? 'text-primary underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setAuthMode('register')}
                      >
                        Créer un compte
                      </button>
                    </div>

                    {authMode === 'register' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="auth-name">Nom et prénom</Label>
                          <Input
                            id="auth-name"
                            className="mt-1.5 h-11"
                            value={authForm.name}
                            onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))}
                            autoComplete="name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="auth-phone">Téléphone (facultatif)</Label>
                          <Input
                            id="auth-phone"
                            type="tel"
                            className="mt-1.5 h-11"
                            value={authForm.phone}
                            onChange={(e) => setAuthForm((p) => ({ ...p, phone: e.target.value }))}
                            autoComplete="tel"
                          />
                        </div>
                      </div>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="auth-email">E-mail</Label>
                        <Input
                          id="auth-email"
                          type="email"
                          className="mt-1.5 h-11"
                          value={authForm.email}
                          onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))}
                          autoComplete="email"
                        />
                      </div>
                      <div>
                        <Label htmlFor="auth-password">Mot de passe</Label>
                        <Input
                          id="auth-password"
                          type="password"
                          className="mt-1.5 h-11"
                          value={authForm.password}
                          onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
                          autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="h-11" disabled={authLoading}>
                      {authLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      {authMode === 'login' ? 'Se connecter' : 'Créer mon compte'}
                    </Button>
                  </form>
                )}

                <div className="mt-6 flex justify-end">
                  <Button className="h-11" onClick={continueFromStep1}>
                    Continuer
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* ÉTAPE 2 — Coordonnées */}
          {step === 2 ? (
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-semibold">Coordonnées de livraison</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Où devons-nous livrer votre création ?
                </p>

                {account && account.addresses.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">Vos adresses enregistrées</p>
                    {account.addresses.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                      >
                        <div className="min-w-0 text-sm">
                          <p className="font-semibold">{a.label || 'Adresse'}</p>
                          <p className="text-xs text-muted-foreground">
                            {[a.country, a.city, a.commune, a.quarter, a.street]
                              .filter(Boolean)
                              .join(' — ')}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-11 sm:min-h-9"
                          onClick={() => applyAddress(a)}
                        >
                          Utiliser
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 sm:min-h-9"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          city: '',
                          commune: '',
                          quarter: '',
                          street: '',
                          deliveryInstructions: '',
                        }))
                      }
                    >
                      Saisir une nouvelle adresse
                    </Button>
                  </div>
                ) : null}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="co-country">Pays</Label>
                    <Select
                      value={form.country}
                      onValueChange={(v) => setForm((p) => ({ ...p, country: v }))}
                    >
                      <SelectTrigger id="co-country" className="mt-1.5 h-11">
                        <SelectValue placeholder="Choisissez votre pays" />
                      </SelectTrigger>
                      <SelectContent>
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="co-city">Ville</Label>
                    <Input
                      id="co-city"
                      className="mt-1.5 h-11"
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Ex. Cotonou"
                    />
                  </div>
                  <div>
                    <Label htmlFor="co-commune">Commune / région</Label>
                    <Input
                      id="co-commune"
                      className="mt-1.5 h-11"
                      value={form.commune}
                      onChange={(e) => setForm((p) => ({ ...p, commune: e.target.value }))}
                      placeholder="Ex. Cotonou"
                    />
                  </div>
                  <div>
                    <Label htmlFor="co-quarter">Quartier</Label>
                    <Input
                      id="co-quarter"
                      className="mt-1.5 h-11"
                      value={form.quarter}
                      onChange={(e) => setForm((p) => ({ ...p, quarter: e.target.value }))}
                      placeholder="Ex. Fidjrossè"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="co-street">Rue ou repère</Label>
                    <Input
                      id="co-street"
                      className="mt-1.5 h-11"
                      value={form.street}
                      onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                      placeholder="Ex. Rue 12.345, après la pharmacie du marché"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="co-instructions">Instructions pour le livreur (facultatif)</Label>
                    <Textarea
                      id="co-instructions"
                      className="mt-1.5 min-h-20"
                      value={form.deliveryInstructions}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, deliveryInstructions: e.target.value }))
                      }
                      placeholder="Ex. Sonner à la grille verte, appeler avant d'arriver…"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(1)}>
                    Retour
                  </Button>
                  <Button className="h-11" onClick={continueFromStep2} disabled={loadingQuote}>
                    {loadingQuote ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Continuer
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* ÉTAPE 3 — Livraison */}
          {step === 3 && quote ? (
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-semibold">Mode de livraison</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Destination : <strong>{form.country}</strong>
                  {form.city ? ` — ${form.city}` : ''}{' '}
                  <button
                    type="button"
                    className="ml-1 font-medium text-primary underline underline-offset-4"
                    onClick={() => setStep(2)}
                  >
                    Modifier
                  </button>
                </p>

                {hasQuoteErrors ? (
                  <Alert variant="destructive" className="mt-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Complétez la personnalisation</AlertTitle>
                    <AlertDescription>
                      <ul className="mt-1 list-disc space-y-1.5 pl-4">
                        {errorItems.map((it) => (
                          <li key={it.productId}>
                            <span className="font-semibold">{it.name}</span> : {it.errors.join(' ')}{' '}
                            {it.slug ? (
                              <Link
                                to={`/produit/${it.slug}`}
                                className="font-semibold underline underline-offset-4"
                              >
                                Corriger
                              </Link>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                ) : quote.shippingNotAvailable ? (
                  <Alert className="mt-4 border-amber-300 bg-amber-50 text-amber-900">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Livraison à organiser pour cette destination</AlertTitle>
                    <AlertDescription>
                      {quote.shippingMessage ||
                        "Aucun tarif de livraison n'est configuré pour cette destination."}
                      <Button asChild variant="outline" className="mt-3 h-11 border-amber-400 text-amber-900 hover:bg-amber-100">
                        <Link to="/sur-mesure">Demander un devis</Link>
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : quote.shippingOptions.length > 0 ? (
                  <RadioGroup
                    value={form.shippingRateId}
                    onValueChange={selectShipping}
                    className="mt-4 gap-2"
                    aria-label="Choix du mode de livraison"
                  >
                    {quote.shippingOptions.map((o) => (
                      <Label
                        key={o.id}
                        htmlFor={`ship-${o.id}`}
                        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent/60 ${
                          form.shippingRateId === o.id ? 'border-primary bg-accent/60' : ''
                        }`}
                      >
                        <RadioGroupItem id={`ship-${o.id}`} value={o.id} className="mt-1" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">
                            {DELIVERY_MODES[o.mode] || o.mode} — {o.carrier}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {o.mode === 'retrait'
                              ? 'À retirer dès que votre création est prête'
                              : `Livraison en ${delayLabel(o.daysMin, o.daysMax)}`}
                          </span>
                        </span>
                        <span className="whitespace-nowrap text-sm font-semibold text-primary">
                          {o.price === 0
                            ? shippingFreeLabel
                            : formatXOF(o.price)}
                        </span>
                      </Label>
                    ))}
                  </RadioGroup>
                ) : null}

                {loadingQuote ? (
                  <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Recalcul des tarifs et des montants…
                  </p>
                ) : null}

                <div className="mt-5 rounded-md border bg-secondary/50 p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <Clock className="h-4 w-4 text-primary" />
                    Délais estimés
                  </p>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Fabrication artisanale</dt>
                      <dd>{delayLabel(fabricationDays, fabricationDays)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Préparation</dt>
                      <dd>1 à 2 jours ouvrés</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Transport</dt>
                      <dd>{selectedOption ? delayLabel(transportMin, transportMax) : 'à choisir'}</dd>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between gap-2 font-semibold">
                      <dt>Total estimé</dt>
                      <dd>
                        environ {totalDaysMin} à {totalDaysMax} jours (estimé)
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(2)}>
                    Retour
                  </Button>
                  <Button
                    className="h-11"
                    onClick={continueFromStep3}
                    disabled={loadingQuote || hasQuoteErrors}
                  >
                    Continuer
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* ÉTAPE 4 — Paiement */}
          {step === 4 && quote ? (
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-semibold">Moyen de paiement</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choisissez comment vous souhaitez régler votre commande.
                </p>

                {!settings ? (
                  <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Chargement des moyens de paiement…
                  </p>
                ) : (
                  <RadioGroup
                    value={form.paymentMethod}
                    onValueChange={(v) => setForm((p) => ({ ...p, paymentMethod: v }))}
                    className="mt-4 gap-2"
                    aria-label="Choix du moyen de paiement"
                  >
                    <Label
                      htmlFor="pay-mobile"
                      className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent/60 ${
                        form.paymentMethod === 'mobile_money' ? 'border-primary bg-accent/60' : ''
                      }`}
                    >
                      <RadioGroupItem id="pay-mobile" value="mobile_money" className="mt-1" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {PAYMENT_METHODS.mobile_money.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {settings.mobileMoneyInfo || PAYMENT_METHODS.mobile_money.description}
                        </span>
                      </span>
                    </Label>

                    {settings.bankTransferInfo ? (
                      <Label
                        htmlFor="pay-bank"
                        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent/60 ${
                          form.paymentMethod === 'bank_transfer' ? 'border-primary bg-accent/60' : ''
                        }`}
                      >
                        <RadioGroupItem id="pay-bank" value="bank_transfer" className="mt-1" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">
                            {PAYMENT_METHODS.bank_transfer.label}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {settings.bankTransferInfo}
                          </span>
                        </span>
                      </Label>
                    ) : null}

                    <Label
                      htmlFor="pay-card"
                      aria-disabled={!settings.cardsEnabled}
                      className={`flex items-start gap-3 rounded-md border p-3 ${
                        settings.cardsEnabled
                          ? `cursor-pointer transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent/60 ${
                              form.paymentMethod === 'card' ? 'border-primary bg-accent/60' : ''
                            }`
                          : 'pointer-events-none opacity-50'
                      }`}
                    >
                      <RadioGroupItem
                        id="pay-card"
                        value="card"
                        disabled={!settings.cardsEnabled}
                        className="mt-1"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {PAYMENT_METHODS.card.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {settings.cardsEnabled
                            ? PAYMENT_METHODS.card.description
                            : 'Solution de paiement en cours d\'activation'}
                        </span>
                      </span>
                    </Label>

                    {settings.codEnabled ? (
                      <Label
                        htmlFor="pay-cod"
                        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent/60 ${
                          form.paymentMethod === 'cod' ? 'border-primary bg-accent/60' : ''
                        }`}
                      >
                        <RadioGroupItem id="pay-cod" value="cod" className="mt-1" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">
                            {PAYMENT_METHODS.cod.label}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {PAYMENT_METHODS.cod.description}
                          </span>
                        </span>
                      </Label>
                    ) : null}
                  </RadioGroup>
                )}

                <Alert className="mt-5 border-amber-300 bg-amber-50 text-amber-900">
                  <ShieldCheck className="h-4 w-4" />
                  <AlertTitle>Transparence sur le paiement</AlertTitle>
                  <AlertDescription>
                    Votre commande est enregistrée avec le statut « Paiement en attente » et ne sera
                    marquée comme payée qu&apos;après confirmation effective par l&apos;atelier. Les
                    instructions sont envoyées par e-mail ; une confirmation est également possible
                    via WhatsApp.
                  </AlertDescription>
                </Alert>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(3)}>
                    Retour
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 3 && !quote && loadingQuote ? (
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-3">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-16 w-full rounded-md" />
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* ------- Récapitulatif ------- */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardContent className="p-4 sm:p-5">
              <h2 className="font-display text-lg font-semibold">Récapitulatif</h2>

              {loadingQuote && !quote ? (
                <div className="mt-4 space-y-3">
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="flex items-center gap-3">
                      <Skeleton className="h-14 w-14 rounded-md" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : quote ? (
                <>
                  <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                    {quote.items.map((it) => (
                      <li key={`${it.productId}-${it.slug}`} className="flex items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border bg-secondary">
                          {it.image ? (
                            <Image
                              src={it.image}
                              alt={`Photo de ${it.name}`}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{it.name}</p>
                          <p className="text-xs text-muted-foreground">
                            × {it.quantity}
                            {it.unitCustomizationPrice > 0 ? ' · personnalisé' : ''}
                          </p>
                        </div>
                        <p className="whitespace-nowrap text-sm font-semibold">
                          {formatXOF(it.lineTotal)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <Separator className="my-4" />

                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Sous-total articles</span>
                      <span>{formatXOF(articlesSubtotal)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Personnalisation</span>
                      <span>{formatXOF(quote.customizationTotal)}</span>
                    </div>
                    {quote.totals.discount > 0 ? (
                      <div className="flex justify-between gap-2 font-medium text-emerald-700">
                        <span>
                          Remise {quote.promo?.code ? `(${quote.promo.code})` : ''}
                        </span>
                        <span>-{formatXOF(quote.totals.discount)}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Livraison</span>
                      <span>
                        {selectedOption
                          ? quote.totals.shipping === 0
                            ? shippingFreeLabel
                            : formatXOF(quote.totals.shipping)
                          : 'à choisir'}
                      </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between gap-2 text-base font-bold">
                      <span>TOTAL</span>
                      <span className="text-primary">{formatXOF(quote.totals.total)}</span>
                    </div>
                  </div>

                  {quote.promo ? (
                    <Badge
                      variant="outline"
                      className="mt-3 border-emerald-300 bg-emerald-50 text-emerald-800"
                    >
                      Code {quote.promo.code} appliqué
                    </Badge>
                  ) : null}
                </>
              ) : null}

              <div className="mt-5 rounded-md border bg-secondary/40 p-3">
                <Label htmlFor="promo" className="flex items-center gap-1.5 text-sm">
                  <Tag className="h-3.5 w-3.5 text-primary" />
                  Code promotionnel
                </Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    id="promo"
                    className="h-9"
                    value={form.promoCode}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, promoCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="Ex. ALXCO10"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 shrink-0"
                    onClick={() => void applyPromo()}
                    disabled={promoLoading || !quote}
                  >
                    {promoLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      'Appliquer'
                    )}
                  </Button>
                </div>
              </div>

              <Button
                className="mt-5 h-11 w-full text-base"
                onClick={() => void submitOrder()}
                disabled={
                  submitting ||
                  loadingQuote ||
                  !quote ||
                  hasQuoteErrors ||
                  !!quote?.shippingNotAvailable ||
                  (!form.shippingRateId && !!quote && quote.shippingOptions.length > 0)
                }
              >
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Confirmer ma commande
              </Button>
              <p className="mt-3 text-xs text-muted-foreground">
                En confirmant, vous acceptez d&apos;être contacté par l&apos;atelier pour valider
                votre personnalisation puis votre paiement.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
