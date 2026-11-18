'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { useCart } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF, delayLabel } from '@/lib/format'
import {
  PAYMENT_METHODS,
  DELIVERY_MODES,
  SHIPPING_ZONES,
  COUNTRY_ZONE,
  citiesForCountry,
} from '@/lib/constants'
import { useI18n } from '@/lib/i18n'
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
  SelectGroup,
  SelectItem,
  SelectLabel,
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

const STEPS: { n: number; labelKey: string; icon: LucideIcon }[] = [
  { n: 1, labelKey: 'co.step1.label', icon: User },
  { n: 2, labelKey: 'co.step2.label', icon: MapPin },
  { n: 3, labelKey: 'co.step3.label', icon: Truck },
  { n: 4, labelKey: 'co.step4.label', icon: CreditCard },
]

function emailValid(v: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)
}

export function CheckoutView() {
  const { t, lang } = useI18n()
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
          err instanceof ApiError ? err.message : t('co.quote.error')
        )
      } finally {
        setLoadingQuote(false)
      }
    },
    [t]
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
      if (!form.customerName.trim()) missing.push(t('co.name.label'))
      if (!emailValid(form.customerEmail.trim())) missing.push(t('co.email.valid'))
      if (!form.customerPhone.trim()) missing.push(t('co.missing.phone'))
    } else if (!account) {
      missing.push(t('co.missing.auth'))
    }
    return missing
  }

  function validateStep2(): string[] {
    const missing: string[] = []
    if (!form.country.trim()) missing.push(t('co.country'))
    if (!form.city.trim()) missing.push(t('co.city'))
    if (!form.quarter.trim()) missing.push(t('co.quarter'))
    if (!form.street.trim()) missing.push(t('co.street'))
    return missing
  }

  function continueFromStep1() {
    const missing = validateStep1()
    if (missing.length) {
      toast.error(t('co.missing.fields', { fields: missing.join(', ') }))
      return
    }
    setStep(2)
  }

  function continueFromStep2() {
    const missing = validateStep2()
    if (missing.length) {
      toast.error(t('co.missing.fields', { fields: missing.join(', ') }))
      return
    }
    void (async () => {
      await loadQuote()
      setStep(3)
    })()
  }

  function continueFromStep3() {
    if (!quote) {
      toast.error(t('co.quote.wait'))
      return
    }
    if (!form.shippingRateId && quote.shippingOptions.length > 0) {
      toast.error(t('co.ship.choose'))
      return
    }
    setStep(4)
  }

  async function handleAuth(e?: React.FormEvent) {
    e?.preventDefault()
    const email = authForm.email.trim()
    const password = authForm.password
    if (authMode === 'register' && !authForm.name.trim()) {
      toast.error(t('co.auth.nameRequired'))
      return
    }
    if (!email || !password) {
      toast.error(t('co.auth.credentials'))
      return
    }
    if (!emailValid(email)) {
      toast.error(t('co.auth.emailInvalid'))
      return
    }
    if (authMode === 'register' && password.length < 6) {
      toast.error(t('co.auth.passwordShort'))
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
            ? t('co.auth.loginOk')
            : t('co.auth.registerOk')
        )
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('co.auth.error'))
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
    toast.info(t('co.address.applied'))
  }

  function selectShipping(id: string) {
    setForm((p) => ({ ...p, shippingRateId: id }))
    void loadQuote({ shippingRateId: id })
  }

  async function applyPromo() {
    const code = form.promoCode.trim().toUpperCase()
    if (!code) {
      toast.error(t('co.promo.required'))
      return
    }
    if (!quote) {
      toast.error(t('co.promo.notReady'))
      return
    }
    setPromoLoading(true)
    try {
      const res = await api.post<{ valid: boolean; message: string }>('/api/promo/validate', {
        code,
        subtotal: quote.totals.subtotal,
      })
      toast.success(res.message || t('co.promo.applied'))
      setForm((p) => ({ ...p, appliedPromo: code }))
      await loadQuote({ promoCode: code })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('co.promo.invalid'))
    } finally {
      setPromoLoading(false)
    }
  }

  async function submitOrder() {
    if (!quote || hasQuoteErrors || quote.shippingNotAvailable) return
    const missing1 = validateStep1()
    const missing2 = validateStep2()
    if (missing1.length || missing2.length) {
      toast.error(t('co.completeSteps'))
      setStep(missing1.length ? 1 : 2)
      return
    }
    if (!form.shippingRateId && quote.shippingOptions.length > 0) {
      toast.error(t('co.ship.chooseBefore'))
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
      toast.success(t('co.order.saved'))
      window.location.hash = `/confirmation/${res.number}`
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : t('co.order.error')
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
          title={t('cart.empty.title')}
          description={t('co.empty.text')}
          actionLabel={t('home.cta.catalog')}
          actionTo="/catalogue"
        />
      </div>
    )
  }

  const shippingFreeLabel = quote?.freeShippingApplied ? t('co.ship.included') : t('co.ship.free')

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">

      <h1 className="font-display text-2xl font-bold sm:text-3xl">{t('co.title')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('co.subtitle')}
      </p>

      {/* Stepper */}
      <ol className="mt-6 flex items-center" aria-label={t('co.steps.aria')}>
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
                aria-label={
                  done
                    ? t('co.step.ariaDone', { n: s.n, label: t(s.labelKey) })
                    : t('co.step.aria', { n: s.n, label: t(s.labelKey) })
                }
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
                  {t(s.labelKey)}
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
                <h2 className="font-display text-lg font-semibold">{t('co.step1.label')}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('co.s1.subtitle')}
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
                      <span className="block text-sm font-semibold">{t('co.guest.title')}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {t('co.guest.text')}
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
                      <span className="block text-sm font-semibold">{t('co.login')}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {t('co.login.text')}
                      </span>
                    </span>
                  </button>
                </div>

                {form.guestMode === 'guest' ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor="co-name">{t('co.name.label')}</Label>
                      <Input
                        id="co-name"
                        className="mt-1.5 h-11"
                        value={form.customerName}
                        onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                        placeholder={t('co.name.placeholder')}
                        autoComplete="name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="co-email">{t('co.email.label')}</Label>
                      <Input
                        id="co-email"
                        type="email"
                        className="mt-1.5 h-11"
                        value={form.customerEmail}
                        onChange={(e) => setForm((p) => ({ ...p, customerEmail: e.target.value }))}
                        placeholder={t('co.email.placeholder')}
                        autoComplete="email"
                      />
                    </div>
                    <div>
                      <Label htmlFor="co-phone">{t('co.phone.label')}</Label>
                      <Input
                        id="co-phone"
                        type="tel"
                        className="mt-1.5 h-11"
                        value={form.customerPhone}
                        onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                        placeholder={t('co.phone.placeholder')}
                        autoComplete="tel"
                      />
                    </div>
                  </div>
                ) : account ? (
                  <div className="mt-5 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
                    {t('co.loggedIn.a')} <strong>{account.name}</strong> ({account.email}).{' '}
                    {t('co.loggedIn.b')}
                  </div>
                ) : (
                  <form onSubmit={handleAuth} className="mt-5 space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <button
                        type="button"
                        className={`font-medium ${authMode === 'login' ? 'text-primary underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setAuthMode('login')}
                      >
                        {t('co.haveAccount')}
                      </button>
                      <span className="text-muted-foreground">·</span>
                      <button
                        type="button"
                        className={`font-medium ${authMode === 'register' ? 'text-primary underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setAuthMode('register')}
                      >
                        {t('co.createAccount')}
                      </button>
                    </div>

                    {authMode === 'register' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor="auth-name">{t('co.name.label')}</Label>
                          <Input
                            id="auth-name"
                            className="mt-1.5 h-11"
                            value={authForm.name}
                            onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))}
                            autoComplete="name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="auth-phone">{t('co.phone.optional')}</Label>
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
                        <Label htmlFor="auth-email">{t('co.email.label')}</Label>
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
                        <Label htmlFor="auth-password">{t('co.password')}</Label>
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
                      {authMode === 'login' ? t('co.login') : t('co.createAccount.submit')}
                    </Button>
                  </form>
                )}

                <div className="mt-6 flex justify-end">
                  <Button className="h-11" onClick={continueFromStep1}>
                    {t('co.continue')}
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
                <h2 className="font-display text-lg font-semibold">{t('co.s2.title')}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('co.s2.subtitle')}
                </p>

                {account && account.addresses.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">{t('co.savedAddresses')}</p>
                    {account.addresses.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                      >
                        <div className="min-w-0 text-sm">
                          <p className="font-semibold">{a.label || t('co.address.default')}</p>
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
                          {t('co.address.use')}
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
                      {t('co.address.new')}
                    </Button>
                  </div>
                ) : null}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="co-country">{t('co.country')}</Label>
                    <Select
                      value={form.country}
                      onValueChange={(v) =>
                        setForm((p) => ({
                          ...p,
                          country: v,
                          // la ville saisie peut ne pas exister dans le nouveau pays
                          city: citiesForCountry(v).includes(p.city) ? p.city : '',
                        }))
                      }
                    >
                      <SelectTrigger id="co-country" className="mt-1.5 h-11">
                        <SelectValue placeholder={t('co.country.placeholder')} />
                      </SelectTrigger>
                      <SelectContent>
                        {SHIPPING_ZONES.map((zone) => {
                          const zoneCountries = Object.keys(COUNTRY_ZONE).filter(
                            (c) => COUNTRY_ZONE[c] === zone.id,
                          )
                          return (
                            <SelectGroup key={zone.id}>
                              <SelectLabel>{t(`zone.${zone.id}`)}</SelectLabel>
                              {zoneCountries.map((c) => (
                                <SelectItem key={c} value={c}>
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="co-city">{t('co.city')}</Label>
                    <Input
                      id="co-city"
                      className="mt-1.5 h-11"
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder={t('co.city.placeholder')}
                      list="cities-checkout"
                      autoComplete="off"
                      aria-describedby="cities-checkout-hint"
                    />
                    <datalist id="cities-checkout">
                      {citiesForCountry(form.country).map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                  </div>
                  <div id="cities-checkout-hint" className="sm:col-span-2">
                    {form.country && citiesForCountry(form.country).length > 0 ? (
                      <>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {t('co.city.served', {
                            cities: citiesForCountry(form.country).slice(0, 10).join(' · '),
                          })}
                          {citiesForCountry(form.country).length > 10
                            ? ` ${t('co.city.servedMore', {
                                count: citiesForCountry(form.country).length,
                              })}`
                            : ''}
                        </p>
                        {form.city.trim() &&
                        !citiesForCountry(form.country).includes(form.city.trim()) ? (
                          <p className="mt-1 text-xs leading-relaxed text-amber-700">
                            {t('co.city.unknown', {
                              city: form.city.trim(),
                              country: form.country,
                            })}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {t('co.country.zoneHint')}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="co-commune">{t('co.commune')}</Label>
                    <Input
                      id="co-commune"
                      className="mt-1.5 h-11"
                      value={form.commune}
                      onChange={(e) => setForm((p) => ({ ...p, commune: e.target.value }))}
                      placeholder={t('co.city.placeholder')}
                    />
                  </div>
                  <div>
                    <Label htmlFor="co-quarter">{t('co.quarter')}</Label>
                    <Input
                      id="co-quarter"
                      className="mt-1.5 h-11"
                      value={form.quarter}
                      onChange={(e) => setForm((p) => ({ ...p, quarter: e.target.value }))}
                      placeholder={t('co.quarter.placeholder')}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="co-street">{t('co.street')}</Label>
                    <Input
                      id="co-street"
                      className="mt-1.5 h-11"
                      value={form.street}
                      onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                      placeholder={t('co.street.placeholder')}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="co-instructions">{t('co.instructions')}</Label>
                    <Textarea
                      id="co-instructions"
                      className="mt-1.5 min-h-20"
                      value={form.deliveryInstructions}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, deliveryInstructions: e.target.value }))
                      }
                      placeholder={t('co.instructions.placeholder')}
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(1)}>
                    {t('common.back')}
                  </Button>
                  <Button className="h-11" onClick={continueFromStep2} disabled={loadingQuote}>
                    {loadingQuote ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {t('co.continue')}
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
                <h2 className="font-display text-lg font-semibold">{t('co.s3.title')}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('co.destination')} <strong>{form.country}</strong>
                  {form.city ? ` — ${form.city}` : ''}{' '}
                  <button
                    type="button"
                    className="ml-1 font-medium text-primary underline underline-offset-4"
                    onClick={() => setStep(2)}
                  >
                    {t('co.edit')}
                  </button>
                </p>
                {quote.shippingOptions[0]?.zone ? (
                  <p className="mt-2">
                    <Badge variant="outline" className="border-orange-300 bg-orange-50 text-orange-800">
                      {t('co.destination.zone')} : {t(`zone.${quote.shippingOptions[0].zone}`)}
                    </Badge>
                  </p>
                ) : null}

                {hasQuoteErrors ? (
                  <Alert variant="destructive" className="mt-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>{t('co.errors.title')}</AlertTitle>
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
                                {t('co.fix')}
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
                    <AlertTitle>{t('co.ship.unavailable.title')}</AlertTitle>
                    <AlertDescription>
                      {quote.shippingMessage ||
                        t('co.ship.unavailable.text')}
                      <Button asChild variant="outline" className="mt-3 h-11 border-amber-400 text-amber-900 hover:bg-amber-100">
                        <Link to="/sur-mesure">{t('prod.quote.cta')}</Link>
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : quote.shippingOptions.length > 0 ? (
                  <RadioGroup
                    value={form.shippingRateId}
                    onValueChange={selectShipping}
                    className="mt-4 gap-2"
                    aria-label={t('co.ship.aria')}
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
                              ? t('co.ship.pickup')
                              : t('co.ship.eta', { days: delayLabel(o.daysMin, o.daysMax, lang) })}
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
                    {t('co.recalc')}
                  </p>
                ) : null}

                <div className="mt-5 rounded-md border bg-secondary/50 p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <Clock className="h-4 w-4 text-primary" />
                    {t('co.delays.title')}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">{t('co.delays.fabrication')}</dt>
                      <dd>{delayLabel(fabricationDays, fabricationDays, lang)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">{t('co.delays.prep')}</dt>
                      <dd>{t('co.delays.prepDays')}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">{t('co.delays.transport')}</dt>
                      <dd>{selectedOption ? delayLabel(transportMin, transportMax, lang) : t('co.tbd')}</dd>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between gap-2 font-semibold">
                      <dt>{t('co.delays.total')}</dt>
                      <dd>
                        {t('co.delays.totalDays', { min: totalDaysMin, max: totalDaysMax })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(2)}>
                    {t('common.back')}
                  </Button>
                  <Button
                    className="h-11"
                    onClick={continueFromStep3}
                    disabled={loadingQuote || hasQuoteErrors}
                  >
                    {t('co.continue')}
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
                <h2 className="font-display text-lg font-semibold">{t('co.s4.title')}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('co.s4.subtitle')}
                </p>

                {!settings ? (
                  <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('co.payment.loading')}
                  </p>
                ) : (
                  <RadioGroup
                    value={form.paymentMethod}
                    onValueChange={(v) => setForm((p) => ({ ...p, paymentMethod: v }))}
                    className="mt-4 gap-2"
                    aria-label={t('co.payment.aria')}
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
                            : t('co.payment.cardPending')}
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
                  <AlertTitle>{t('co.payment.notice.title')}</AlertTitle>
                  <AlertDescription>
                    {t('co.payment.notice.text')}
                  </AlertDescription>
                </Alert>

                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" className="h-11" onClick={() => setStep(3)}>
                    {t('common.back')}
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
              <h2 className="font-display text-lg font-semibold">{t('cart.summary.title')}</h2>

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
                              alt={t('cart.item.photo', { name: it.name })}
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
                            {it.unitCustomizationPrice > 0 ? t('co.item.customized') : ''}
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
                      <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                      <span>{formatXOF(articlesSubtotal)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{t('cart.customization')}</span>
                      <span>{formatXOF(quote.customizationTotal)}</span>
                    </div>
                    {quote.totals.discount > 0 ? (
                      <div className="flex justify-between gap-2 font-medium text-emerald-700">
                        <span>
                          {t('co.discount')} {quote.promo?.code ? `(${quote.promo.code})` : ''}
                        </span>
                        <span>-{formatXOF(quote.totals.discount)}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{t('co.shipping')}</span>
                      <span>
                        {selectedOption
                          ? quote.totals.shipping === 0
                            ? shippingFreeLabel
                            : formatXOF(quote.totals.shipping)
                          : t('co.tbd')}
                      </span>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between gap-2 text-base font-bold">
                      <span>{t('co.total')}</span>
                      <span className="text-primary">{formatXOF(quote.totals.total)}</span>
                    </div>
                  </div>

                  {quote.promo ? (
                    <Badge
                      variant="outline"
                      className="mt-3 border-emerald-300 bg-emerald-50 text-emerald-800"
                    >
                      {t('co.promo.badge', { code: quote.promo.code })}
                    </Badge>
                  ) : null}
                </>
              ) : null}

              <div className="mt-5 rounded-md border bg-secondary/40 p-3">
                <Label htmlFor="promo" className="flex items-center gap-1.5 text-sm">
                  <Tag className="h-3.5 w-3.5 text-primary" />
                  {t('co.promo.label')}
                </Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    id="promo"
                    className="h-9"
                    value={form.promoCode}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, promoCode: e.target.value.toUpperCase() }))
                    }
                    placeholder={t('co.promo.placeholder')}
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
                      t('co.promo.apply')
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
                {t('co.confirm')}
              </Button>
              <p className="mt-3 text-xs text-muted-foreground">
                {t('co.confirm.note')}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
