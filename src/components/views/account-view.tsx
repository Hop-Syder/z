'use client'

/* Vue « Mon compte » : connexion / inscription, commandes, favoris, adresses, demandes sur mesure, sécurité. */

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { useFavorites } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF, formatDate, delayLabel } from '@/lib/format'
import { PAYMENT_STATUS, CUSTOM_REQUEST_STATUS, COUNTRIES } from '@/lib/constants'
import { useI18n } from '@/lib/i18n'
import { StatusBadge, CustomizationSummary } from '@/components/shop/status-badge'
import { OrderTimeline } from '@/components/shop/order-timeline'
import { EmptyState } from '@/components/shop/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Loader2,
  LogOut,
  Gem,
  Package,
  Heart,
  MapPin,
  PenTool,
  ShieldCheck,
  Trash2,
  Plus,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Bell,
  Clock,
  Hammer,
  Truck,
} from 'lucide-react'
import type { AccountDTO, CustomRequestDTO, OrderDTO, Product } from '@/lib/types'

type MeResponse = { account: AccountDTO | null; orders: OrderDTO[]; customRequests: CustomRequestDTO[] }
type LoginResponse = { account: { id: string; email: string; name: string; phone: string } }

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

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

function RequestStatusBadge({ status }: { status: string }) {
  const meta = CUSTOM_REQUEST_STATUS[status]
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

/* ----------------------------- Écran connexion / inscription ----------------------------- */

function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const { t, lang } = useI18n()
  const [authTab, setAuthTab] = useState('connexion')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState('')

  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirm, setRegConfirm] = useState('')
  const [regLoading, setRegLoading] = useState(false)
  const [regError, setRegError] = useState('')

  const submitLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    if (!EMAIL_RE.test(loginEmail.trim()) || !loginPassword) {
      const msg = t('acc.login.invalid')
      setLoginError(msg)
      toast.error(msg)
      return
    }
    setLoginLoading(true)
    api
      .post<LoginResponse>('/api/auth/login', { email: loginEmail.trim(), password: loginPassword })
      .then((res) => {
        toast.success(t('acc.login.welcome', { name: res.account.name || '' }))
        setLoginPassword('')
        onSuccess()
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : t('acc.login.error')
        setLoginError(msg)
        toast.error(msg)
      })
      .finally(() => setLoginLoading(false))
  }

  const submitRegister = (e: React.FormEvent) => {
    e.preventDefault()
    setRegError('')
    if (!regName.trim()) {
      const msg = t('acc.reg.nameRequired')
      setRegError(msg)
      toast.error(msg)
      return
    }
    if (!EMAIL_RE.test(regEmail.trim())) {
      const msg = t('co.auth.emailInvalid')
      setRegError(msg)
      toast.error(msg)
      return
    }
    if (regPassword.length < 6) {
      const msg = t('co.auth.passwordShort')
      setRegError(msg)
      toast.error(msg)
      return
    }
    if (regPassword !== regConfirm) {
      const msg = t('acc.reg.mismatch')
      setRegError(msg)
      toast.error(msg)
      return
    }
    setRegLoading(true)
    api
      .post<LoginResponse>('/api/auth/register', {
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
      })
      .then((res) => {
        toast.success(t('acc.reg.welcome', { name: res.account.name || '' }))
        onSuccess()
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : t('acc.reg.error')
        setRegError(msg)
        toast.error(msg)
      })
      .finally(() => setRegLoading(false))
  }

  return (
    <div className="mx-auto mt-2 w-full max-w-md">
      <div className="mb-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-noir">
          <Gem className="h-7 w-7 text-gold" />
        </span>
        <h1 className="mt-3 font-display text-2xl font-bold">{t('acc.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('acc.subtitle')}
        </p>
      </div>
      <Card>
        <CardContent className="p-5 sm:p-6">
          <Tabs value={authTab} onValueChange={setAuthTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="connexion">{t('acc.tab.login')}</TabsTrigger>
              <TabsTrigger value="inscription">{t('acc.tab.register')}</TabsTrigger>
            </TabsList>

            <TabsContent value="connexion">
              <form onSubmit={submitLogin} className="mt-2 space-y-4" aria-label={t('acc.tab.login')}>
                <div>
                  <Label htmlFor="ac-login-email">{t('co.email.label')}</Label>
                  <Input
                    id="ac-login-email"
                    type="email"
                    className="mt-1"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={t('acc.email.placeholder')}
                    autoComplete="email"
                  />
                </div>
                <div>
                  <Label htmlFor="ac-login-password">{t('acc.password')}</Label>
                  <Input
                    id="ac-login-password"
                    type="password"
                    className="mt-1"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
                {loginError && (
                  <p className="text-sm text-red-700" role="alert">
                    {loginError}
                  </p>
                )}
                <Button type="submit" className="h-11 w-full" disabled={loginLoading}>
                  {loginLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('co.login')}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="inscription">
              <form onSubmit={submitRegister} className="mt-2 space-y-4" aria-label={t('acc.tab.register')}>
                <div>
                  <Label htmlFor="ac-reg-name">{t('co.name.label')}</Label>
                  <Input
                    id="ac-reg-name"
                    className="mt-1"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    autoComplete="name"
                  />
                </div>
                <div>
                  <Label htmlFor="ac-reg-email">{t('co.email.label')}</Label>
                  <Input
                    id="ac-reg-email"
                    type="email"
                    className="mt-1"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder={t('acc.email.placeholder')}
                    autoComplete="email"
                  />
                </div>
                <div>
                  <Label htmlFor="ac-reg-phone">{t('acc.phone.optional')}</Label>
                  <Input
                    id="ac-reg-phone"
                    type="tel"
                    className="mt-1"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+229 01 02 03 04 05"
                    autoComplete="tel"
                  />
                </div>
                <div>
                  <Label htmlFor="ac-reg-password">{t('acc.password')}</Label>
                  <Input
                    id="ac-reg-password"
                    type="password"
                    className="mt-1"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">{t('acc.password.hint')}</p>
                </div>
                <div>
                  <Label htmlFor="ac-reg-confirm">{t('acc.password.confirm')}</Label>
                  <Input
                    id="ac-reg-confirm"
                    type="password"
                    className="mt-1"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                {regError && (
                  <p className="text-sm text-red-700" role="alert">
                    {regError}
                  </p>
                )}
                <Button type="submit" className="h-11 w-full" disabled={regLoading}>
                  {regLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('co.createAccount.submit')}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

/* --------------------------------- Mes commandes --------------------------------- */

function OrderTotals({ order }: { order: OrderDTO }) {
  const { t, lang } = useI18n()
  return (
    <dl className="space-y-2 text-sm">
      {order.customizationTotal > 0 ? (
        <>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t('cart.subtotal')}</dt>
            <dd>{formatXOF(order.subtotal - order.customizationTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t('cart.customization')}</dt>
            <dd>{formatXOF(order.customizationTotal)}</dd>
          </div>
        </>
      ) : (
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t('track.subtotal')}</dt>
          <dd>{formatXOF(order.subtotal)}</dd>
        </div>
      )}
      {order.discount > 0 && (
        <div className="flex justify-between text-emerald-700">
          <dt>{t('track.discount')} {order.promoCode ? `(${order.promoCode})` : ''}</dt>
          <dd>- {formatXOF(order.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{t('co.shipping')}</dt>
        <dd>{order.shippingPrice === 0 ? t('track.freeShip') : formatXOF(order.shippingPrice)}</dd>
      </div>
      <Separator className="my-2" />
      <div className="flex items-baseline justify-between">
        <dt className="font-display text-base font-semibold">{t('common.total')}</dt>
        <dd className="font-display text-lg font-bold text-primary">{formatXOF(order.total)}</dd>
      </div>
    </dl>
  )
}

function OrdersTab({ orders }: { orders: OrderDTO[] }) {
  const { t, lang } = useI18n()
  const [detailOrder, setDetailOrder] = useState<OrderDTO | null>(null)
  const [slugMap, setSlugMap] = useState<Record<string, string>>({})

  /* Au chargement du dialog : correspondance productId → slug pour les liens « Re-commander ». */
  useEffect(() => {
    if (!detailOrder) return
    api
      .get<{ products: Product[] }>('/api/products?limit=48')
      .then((res) => {
        const map: Record<string, string> = {}
        for (const p of res.products || []) map[p.id] = p.slug
        setSlugMap(map)
      })
      .catch(() => setSlugMap({}))
  }, [detailOrder])

  const openDetails = (o: OrderDTO) => {
    setSlugMap({})
    setDetailOrder(o)
  }
  const closeDetails = () => {
    setDetailOrder(null)
    setSlugMap({})
  }

  return (
    <div className="space-y-4">
      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t('acc.orders.empty.title')}
          description={t('acc.orders.empty.text')}
          actionLabel={t('acc.orders.empty.cta')}
          actionTo="/catalogue"
        />
      ) : (
        orders.map((o) => (
          <Card key={o.id}>
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-sm font-bold">{o.number}</p>
                  <StatusBadge status={o.status} />
                  <PaymentBadge status={o.paymentStatus} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('track.placedOn', { date: formatDate(o.createdAt) })} ·{' '}
                  {t('acc.orders.items', {
                    count: o.items.length,
                    s: o.items.length > 1 ? 's' : '',
                    p: o.items.length > 1 ? 's' : '',
                  })}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <p className="font-display text-lg font-bold text-primary">{formatXOF(o.total)}</p>
                <Button className="h-11" onClick={() => openDetails(o)}>
                  {t('acc.orders.details')}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={!!detailOrder} onOpenChange={(open) => { if (!open) closeDetails() }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto custom-scrollbar sm:max-w-2xl">
          {detailOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">
                  {t('track.order')} <span className="font-mono">{detailOrder.number}</span>
                </DialogTitle>
                <DialogDescription>
                  {t('acc.orders.desc')}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={detailOrder.status} />
                <PaymentBadge status={detailOrder.paymentStatus} />
                <span className="text-xs text-muted-foreground">
                  {t('track.placedOn', { date: formatDate(detailOrder.createdAt) })}
                </span>
              </div>

              {/* Articles */}
              <div className="space-y-3">
                {detailOrder.items.map((item) => (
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
                        {t('track.qty')} {item.quantity} · {t('track.unitPrice')}{' '}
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
                      {item.productId && slugMap[item.productId] && (
                        <Link
                          to={`/produit/${slugMap[item.productId]}`}
                          className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-2 hover:underline"
                          ariaLabel={t('acc.orders.reorder.aria', { name: item.name })}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t('acc.orders.reorder')}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Délais */}
              <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-md bg-secondary p-3">
                  <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Hammer className="h-3.5 w-3.5 text-primary" /> {t('track.fabrication')}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {detailOrder.fabricationDays > 0 ? t('track.days.short', { n: detailOrder.fabricationDays }) : '—'}
                  </dd>
                </div>
                <div className="rounded-md bg-secondary p-3">
                  <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Truck className="h-3.5 w-3.5 text-primary" /> {t('track.transport')}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {delayLabel(detailOrder.shippingDaysMin, detailOrder.shippingDaysMax, lang)}
                  </dd>
                </div>
                <div className="rounded-md bg-secondary p-3">
                  <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" /> {t('track.totalEst')}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-primary">
                    {t('track.daysAbout', { n: detailOrder.fabricationDays + 2 + detailOrder.shippingDaysMax })}
                  </dd>
                </div>
              </dl>

              {/* Adresse */}
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold">{detailOrder.shippingLabel || t('acc.orders.addressFallback')}</p>
                  <p className="text-muted-foreground">
                    {[
                      detailOrder.quarter,
                      detailOrder.street,
                      detailOrder.commune,
                      detailOrder.city,
                      detailOrder.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  {detailOrder.deliveryInstructions && (
                    <p className="mt-1 italic text-muted-foreground">
                      {t('track.instructions', { text: detailOrder.deliveryInstructions })}
                    </p>
                  )}
                </div>
              </div>

              {/* Totaux */}
              <OrderTotals order={detailOrder} />

              {/* Chronologie */}
              <div>
                <h3 className="mb-3 font-display text-lg font-semibold">{t('track.timeline')}</h3>
                <OrderTimeline events={detailOrder.events} currentStatus={detailOrder.status} />
              </div>

              <DialogFooter className="gap-2">
                <Button variant="ghost" className="h-11" onClick={closeDetails}>
                  {t('common.close')}
                </Button>
                <Button className="h-11" asChild>
                  <Link to={`/suivi?number=${encodeURIComponent(detailOrder.number)}`}>{t('track.submit')}</Link>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ----------------------------------- Favoris ----------------------------------- */

function FavoritesTab() {
  const { t, lang } = useI18n()
  const hydrated = useHydrated()
  const favorites = useFavorites((s) => s.favorites)
  const toggleFavorite = useFavorites((s) => s.toggle)
  const favCount = useFavorites((s) => s.favorites.length)
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!hydrated || favCount === 0) return
    api
      .get<{ products: Product[] }>('/api/products?limit=48')
      .then((res) => {
        setAllProducts(res.products || [])
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [hydrated, favCount])

  const favProducts = useMemo(
    () => allProducts.filter((p) => favorites.includes(p.id)),
    [allProducts, favorites]
  )

  const removeFavorite = (productId: string) => {
    setLoaded(false) /* rechargement silencieux via l'effet (favCount change) */
    toggleFavorite(productId)
  }

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (favCount === 0) {
    return (
      <EmptyState
        icon={Heart}
        title={t('acc.fav.title')}
        description={t('acc.fav.empty')}
        actionLabel={t('acc.fav.cta')}
        actionTo="/catalogue"
      />
    )
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        {t('acc.fav.loading')}
      </div>
    )
  }

  if (favProducts.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
        {t('acc.fav.gone')}
      </p>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {favProducts.map((p) => (
        <div key={p.id} className="group relative overflow-hidden rounded-lg border bg-card">
          <Link to={`/produit/${p.slug}`} ariaLabel={t('acc.fav.view.aria', { name: p.name })} className="block">
            <div className="relative aspect-square bg-secondary">
              {p.images[0] ? (
                <Image
                  src={p.images[0]}
                  alt={p.name}
                  fill
                  sizes="(min-width: 640px) 220px, 45vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : null}
            </div>
            <div className="p-3">
              <p className="line-clamp-1 text-sm font-semibold">{p.name}</p>
              <p className="mt-0.5 text-sm font-bold text-primary">{formatXOF(p.basePrice)}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => removeFavorite(p.id)}
            aria-label={t('acc.fav.remove.aria', { name: p.name })}
            className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full border bg-background/90 shadow-sm transition-colors hover:bg-accent"
          >
            <Heart className="h-4 w-4 fill-primary text-primary" />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ----------------------------------- Adresses ----------------------------------- */

type AddressForm = {
  label: string
  country: string
  city: string
  commune: string
  quarter: string
  street: string
  instructions: string
}

const EMPTY_ADDRESS: AddressForm = {
  label: '',
  country: 'Bénin',
  city: '',
  commune: '',
  quarter: '',
  street: '',
  instructions: '',
}

function AddressesTab({ account, onChanged }: { account: AccountDTO; onChanged: () => void }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<AddressForm>(EMPTY_ADDRESS)
  const [saving, setSaving] = useState(false)
  const [inlineError, setInlineError] = useState('')

  const update = (patch: Partial<AddressForm>) => setForm((f) => ({ ...f, ...patch }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.city.trim()) {
      const msg = t('acc.addr.cityRequired')
      setInlineError(msg)
      toast.error(msg)
      return
    }
    setSaving(true)
    setInlineError('')
    api
      .post<{ ok: boolean }>('/api/account/addresses', { ...form })
      .then(() => {
        toast.success(t('acc.addr.saved'))
        setOpen(false)
        setForm(EMPTY_ADDRESS)
        onChanged()
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : t('acc.addr.saveError')
        setInlineError(msg)
        toast.error(msg)
      })
      .finally(() => setSaving(false))
  }

  const remove = (id: string) => {
    api
      .del<{ ok: boolean }>(`/api/account/addresses?id=${encodeURIComponent(id)}`)
      .then(() => {
        toast.success(t('acc.addr.deleted'))
        onChanged()
      })
      .catch((err) =>
        toast.error(err instanceof ApiError ? err.message : t('acc.addr.deleteError'))
      )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="h-11">
              <Plus className="h-4 w-4" />
              {t('acc.addr.add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto custom-scrollbar sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">{t('acc.addr.new.title')}</DialogTitle>
              <DialogDescription>
                {t('acc.addr.new.desc')}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4" aria-label={t('acc.addr.form.aria')}>
              <div>
                <Label htmlFor="ad-label">{t('acc.addr.label')}</Label>
                <Input
                  id="ad-label"
                  className="mt-1"
                  value={form.label}
                  onChange={(e) => update({ label: e.target.value })}
                  placeholder={t('acc.addr.label.placeholder')}
                />
              </div>
              <div>
                <Label htmlFor="ad-country">{t('co.country')}</Label>
                <Select value={form.country} onValueChange={(v) => update({ country: v })}>
                  <SelectTrigger id="ad-country" className="mt-1">
                    <SelectValue placeholder={t('acc.addr.country.placeholder')} />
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ad-city">{t('co.city')}</Label>
                  <Input
                    id="ad-city"
                    className="mt-1"
                    value={form.city}
                    onChange={(e) => update({ city: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="ad-commune">{t('acc.addr.commune')}</Label>
                  <Input
                    id="ad-commune"
                    className="mt-1"
                    value={form.commune}
                    onChange={(e) => update({ commune: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ad-quarter">{t('co.quarter')}</Label>
                  <Input
                    id="ad-quarter"
                    className="mt-1"
                    value={form.quarter}
                    onChange={(e) => update({ quarter: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="ad-street">{t('acc.addr.street')}</Label>
                  <Input
                    id="ad-street"
                    className="mt-1"
                    value={form.street}
                    onChange={(e) => update({ street: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="ad-instructions">{t('acc.addr.instructions')}</Label>
                <Textarea
                  id="ad-instructions"
                  className="mt-1"
                  rows={2}
                  value={form.instructions}
                  onChange={(e) => update({ instructions: e.target.value })}
                  placeholder={t('acc.addr.instructions.placeholder')}
                />
              </div>
              {inlineError && (
                <p className="text-sm text-red-700" role="alert">
                  {inlineError}
                </p>
              )}
              <DialogFooter className="gap-2">
                <Button type="button" variant="ghost" className="h-11" onClick={() => setOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" className="h-11" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('common.save')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {account.addresses.length === 0 ? (
        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          {t('acc.addr.empty')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {account.addresses.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{a.label || t('co.address.default')}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[a.street, a.quarter, a.commune, a.city, a.country].filter(Boolean).join(', ')}
                    </p>
                    {a.instructions && (
                      <p className="mt-1 text-xs italic text-muted-foreground">
                        {t('acc.addr.instructionsLine', { text: a.instructions })}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0 text-red-700 hover:bg-red-50 hover:text-red-800"
                    onClick={() => remove(a.id)}
                    aria-label={t('acc.addr.delete.aria', { label: a.label || t('acc.addr.noLabel') })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------ Demandes sur mesure ------------------------------ */

function RequestsTab({ requests }: { requests: CustomRequestDTO[] }) {
  const { t, lang } = useI18n()
  const [acceptedIds, setAcceptedIds] = useState<string[]>([])

  const acceptQuote = (id: string) => {
    setAcceptedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
    toast.success(t('acc.req.accepted'))
  }

  if (requests.length === 0) {
    return (
      <EmptyState
        icon={PenTool}
        title={t('acc.req.empty.title')}
        description={t('acc.req.empty.text')}
        actionLabel={t('footer.shop.custom')}
        actionTo="/sur-mesure"
      />
    )
  }

  return (
    <div className="space-y-4">
      {requests.map((r) => (
        <Card key={r.id}>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{r.type}</p>
              <RequestStatusBadge status={r.status} />
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{r.description}</p>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {r.budget && (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted-foreground">{t('acc.req.budget')}</dt>
                  <dd>{r.budget}</dd>
                </div>
              )}
              {r.desiredDate && (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted-foreground">{t('acc.req.date')}</dt>
                  <dd>{r.desiredDate}</dd>
                </div>
              )}
              {r.dimensions && (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted-foreground">{t('acc.req.dimensions')}</dt>
                  <dd>{r.dimensions}</dd>
                </div>
              )}
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              {t('acc.req.sentOn', { date: formatDate(r.createdAt) })} · {t('acc.req.ref')}{' '}
              <span className="font-mono">{r.id}</span>
            </p>

            {r.status === 'devis_envoye' && r.quotePrice > 0 && (
              <div className="mt-4 rounded-md border border-gold bg-accent p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-accent-foreground">
                  <Sparkles className="h-4 w-4 shrink-0 text-gold" />
                  {t('acc.req.proposal')}
                </p>
                {r.quoteMessage && (
                  <p className="mt-2 whitespace-pre-line text-sm text-accent-foreground">{r.quoteMessage}</p>
                )}
                <p className="mt-2 text-sm font-semibold text-accent-foreground">
                  {t('acc.req.quote')} {formatXOF(r.quotePrice)}
                  {r.quoteDays > 0
                    ? t('acc.req.leadtime', {
                        n: r.quoteDays,
                        s: r.quoteDays > 1 ? 's' : '',
                        p: r.quoteDays > 1 ? 's' : '',
                      })
                    : ''}
                </p>
                <Button
                  className="mt-3 h-11"
                  onClick={() => acceptQuote(r.id)}
                  disabled={acceptedIds.includes(r.id)}
                >
                  {acceptedIds.includes(r.id) ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      {t('acc.req.acceptedLabel')}
                    </>
                  ) : (
                    t('acc.req.accept')
                  )}
                </Button>
                <p className="mt-2 text-xs text-accent-foreground/80">
                  {t('acc.req.note')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/* ----------------------------------- Sécurité ----------------------------------- */

function SecurityTab() {
  const { t, lang } = useI18n()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [inlineError, setInlineError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!current) {
      const msg = t('acc.sec.currentRequired')
      setInlineError(msg)
      toast.error(msg)
      return
    }
    if (next.length < 6) {
      const msg = t('acc.sec.newShort')
      setInlineError(msg)
      toast.error(msg)
      return
    }
    if (next !== confirm) {
      const msg = t('acc.sec.mismatch')
      setInlineError(msg)
      toast.error(msg)
      return
    }
    setSaving(true)
    setInlineError('')
    api
      .post<{ ok: boolean }>('/api/account/password', { currentPassword: current, newPassword: next })
      .then(() => {
        toast.success(t('acc.sec.updated'))
        setCurrent('')
        setNext('')
        setConfirm('')
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : t('acc.sec.error')
        setInlineError(msg)
        toast.error(msg)
      })
      .finally(() => setSaving(false))
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <Card>
        <CardContent className="p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold">{t('acc.sec.title')}</h3>
          <form onSubmit={submit} className="mt-4 space-y-4" aria-label={t('acc.sec.form.aria')}>
            <div>
              <Label htmlFor="sec-current">{t('acc.sec.current')}</Label>
              <Input
                id="sec-current"
                type="password"
                className="mt-1"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div>
              <Label htmlFor="sec-new">{t('acc.sec.new')}</Label>
              <Input
                id="sec-new"
                type="password"
                className="mt-1"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
              />
              <p className="mt-1 text-xs text-muted-foreground">{t('acc.password.hint')}</p>
            </div>
            <div>
              <Label htmlFor="sec-confirm">{t('acc.sec.confirm')}</Label>
              <Input
                id="sec-confirm"
                type="password"
                className="mt-1"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {inlineError && (
              <p className="text-sm text-red-700" role="alert">
                {inlineError}
              </p>
            )}
            <Button type="submit" className="h-11" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('acc.sec.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Alert>
        <Bell className="h-4 w-4" />
        <AlertTitle>{t('acc.sec.notifications')}</AlertTitle>
        <AlertDescription>
          {t('acc.sec.notifications.text')}
        </AlertDescription>
      </Alert>
    </div>
  )
}

/* ----------------------------------- Vue principale ----------------------------------- */

export function AccountView() {
  const { t, lang } = useI18n()
  const [loading, setLoading] = useState(true)
  const [account, setAccount] = useState<AccountDTO | null>(null)
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [requests, setRequests] = useState<CustomRequestDTO[]>([])
  const [tab, setTab] = useState('commandes')

  const fetchMe = useCallback(() => {
    api
      .get<MeResponse>('/api/auth/me')
      .then((res) => {
        setAccount(res.account || null)
        setOrders(res.orders || [])
        setRequests(res.customRequests || [])
      })
      .catch(() => {
        setAccount(null)
        setOrders([])
        setRequests([])
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  const logout = () => {
    api
      .post<{ ok: boolean }>('/api/auth/logout')
      .then(() => {
        toast.success(t('acc.logout.ok'))
        setAccount(null)
        setOrders([])
        setRequests([])
        setTab('commandes')
      })
      .catch(() => toast.error(t('acc.logout.error')))
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <span
            className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"
            aria-hidden
          />
          <p className="mt-4 text-sm text-muted-foreground">{t('acc.loading')}</p>
        </div>
      ) : !account ? (
        <AuthScreen onSuccess={fetchMe} />
      ) : (
        <>
          <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t('acc.title')}</p>
              <h1 className="mt-1 font-display text-3xl font-bold">{t('acc.hello', { name: account.name })}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{account.email}</p>
            </div>
            <Button variant="outline" className="h-11" onClick={logout}>
              <LogOut className="h-4 w-4" />
              {t('acc.logout')}
            </Button>
          </header>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5">
              <TabsTrigger value="commandes" className="gap-1.5">
                <Package className="h-4 w-4" />
                {t('acc.tab.orders')}
              </TabsTrigger>
              <TabsTrigger value="favoris" className="gap-1.5">
                <Heart className="h-4 w-4" />
                {t('acc.tab.favorites')}
              </TabsTrigger>
              <TabsTrigger value="adresses" className="gap-1.5">
                <MapPin className="h-4 w-4" />
                {t('acc.tab.addresses')}
              </TabsTrigger>
              <TabsTrigger value="sur-mesure" className="gap-1.5">
                <PenTool className="h-4 w-4" />
                {t('nav.custom')}
              </TabsTrigger>
              <TabsTrigger value="securite" className="gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                {t('acc.tab.security')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="commandes" className="mt-6">
              <OrdersTab orders={orders} />
            </TabsContent>
            <TabsContent value="favoris" className="mt-6">
              <FavoritesTab />
            </TabsContent>
            <TabsContent value="adresses" className="mt-6">
              <AddressesTab account={account} onChanged={fetchMe} />
            </TabsContent>
            <TabsContent value="sur-mesure" className="mt-6">
              <RequestsTab requests={requests} />
            </TabsContent>
            <TabsContent value="securite" className="mt-6">
              <SecurityTab />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
