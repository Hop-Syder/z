'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Eye, FileDown, ImagePlus, Mail, MapPin, Phone, Search } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatXOF, formatDateTime, delayLabel } from '@/lib/format'
import { ORDER_STATUS, STATUS_ORDER, PAYMENT_METHODS, PAYMENT_STATUS, DELIVERY_MODES } from '@/lib/constants'
import type { OrderDTO } from '@/lib/types'
import { StatusBadge, CustomizationSummary } from '@/components/shop/status-badge'
import { OrderTimeline } from '@/components/shop/order-timeline'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* --------------------------------- Helpers --------------------------------- */

function PaymentBadge({ status }: { status: string }) {
  const meta = PAYMENT_STATUS[status]
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        meta?.color || 'border-stone-300 bg-stone-100 text-stone-800'
      }`}
    >
      {meta?.label || status}
    </span>
  )
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

/* --------------------------------- Composant --------------------------------- */

type AdminOrdersProps = AdminSectionProps & { onChanged?: () => void }

export function AdminOrders({ onUnauthorized, onChanged }: AdminOrdersProps) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [payment, setPayment] = useState('all')
  const [orders, setOrders] = useState<OrderDTO[]>([])
  const [loading, setLoading] = useState(true)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [selected, setSelected] = useState<OrderDTO | null>(null)
  const [formStatus, setFormStatus] = useState<string>('recue')
  const [tracking, setTracking] = useState('')
  const [internalNotes, setInternalNotes] = useState('')
  const [eventMessage, setEventMessage] = useState('')
  const [savingOrder, setSavingOrder] = useState(false)
  const [paying, setPaying] = useState(false)

  const fetchOrders = useCallback((): Promise<OrderDTO[]> => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (status !== 'all') params.set('status', status)
    if (payment !== 'all') params.set('payment', payment)
    const qs = params.toString()
    return api
      .get<{ orders: OrderDTO[] }>(`/api/admin/orders${qs ? `?${qs}` : ''}`)
      .then((d) => {
        setOrders(d.orders)
        setLoading(false)
        return d.orders
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les commandes.')
        return []
      })
  }, [q, status, payment, onUnauthorized])

  useEffect(() => {
    const t = setTimeout(fetchOrders, 250)
    return () => clearTimeout(t)
  }, [fetchOrders])

  function openOrder(o: OrderDTO) {
    setSelected(o)
    setFormStatus(o.status)
    setTracking(o.trackingNumber || '')
    setInternalNotes(o.internalNotes || '')
    setEventMessage('')
    setSheetOpen(true)
  }

  function saveOrder() {
    if (!selected) return
    setSavingOrder(true)
    const body: Record<string, unknown> = { trackingNumber: tracking, internalNotes }
    if (formStatus !== selected.status) body.status = formStatus
    if (eventMessage.trim()) body.eventMessage = eventMessage.trim()
    api
      .put(`/api/admin/orders/${selected.id}`, body)
      .then(() => {
        toast.success('Commande mise à jour.')
        setEventMessage('')
        return fetchOrders()
      })
      .then((list) => {
        const updated = list.find((o) => o.id === selected.id)
        if (updated) setSelected(updated)
        onChanged?.()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Mise à jour impossible.'))
      .finally(() => setSavingOrder(false))
  }

  function changePayment(ps: 'confirme' | 'rembourse' | 'en_attente') {
    if (!selected) return
    setPaying(true)
    api
      .put(`/api/admin/orders/${selected.id}`, { paymentStatus: ps })
      .then(() => {
        toast.success(
          ps === 'confirme'
            ? 'Paiement confirmé.'
            : ps === 'rembourse'
              ? 'Paiement marqué comme remboursé.'
              : 'Paiement remis en attente.'
        )
        return fetchOrders()
      })
      .then((list) => {
        const updated = list.find((o) => o.id === selected.id)
        if (updated) setSelected(updated)
        onChanged?.()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Mise à jour du paiement impossible.'))
      .finally(() => setPaying(false))
  }

  const addressParts = selected
    ? [selected.street, selected.quarter, selected.commune, selected.city, selected.country].filter(Boolean)
    : []

  return (
    <div className="space-y-4">
      {/* Filtres */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher : numéro, nom, téléphone, e-mail…"
            className="pl-9 bg-card"
            aria-label="Rechercher une commande"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:flex lg:w-auto">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full bg-card lg:w-56" aria-label="Filtrer par statut">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              {(Object.keys(ORDER_STATUS) as (keyof typeof ORDER_STATUS)[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {ORDER_STATUS[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={payment} onValueChange={setPayment}>
            <SelectTrigger className="w-full bg-card lg:w-52" aria-label="Filtrer par paiement">
              <SelectValue placeholder="Tous les paiements" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les paiements</SelectItem>
              {['en_attente', 'confirme', 'rembourse'].map((k) => (
                <SelectItem key={k} value={k}>
                  {PAYMENT_STATUS[k]?.label || k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tableau */}
      {loading && orders.length === 0 ? (
        <LoadingState label="Chargement des commandes…" />
      ) : orders.length === 0 ? (
        <EmptyState title="Aucune commande" description="Aucune commande ne correspond à ces filtres pour le moment." />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Numéro</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Paiement</TableHead>
                <TableHead className="pr-4 text-right">Détail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id} className="cursor-pointer" onClick={() => openOrder(o)}>
                  <TableCell className="pl-4">
                    <span className="font-semibold text-foreground">{o.number}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(o.createdAt)}</TableCell>
                  <TableCell>
                    <div className="max-w-[220px]">
                      <p className="truncate text-sm font-medium">{o.customerName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[o.city, o.country].filter(Boolean).join(', ') || '—'}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm font-bold">{formatXOF(o.total)}</TableCell>
                  <TableCell>
                    <StatusBadge status={o.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <PaymentBadge status={o.paymentStatus} />
                      <span className="text-xs text-muted-foreground">
                        {PAYMENT_METHODS[o.paymentMethod]?.label || o.paymentMethod}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ouvrir le détail de la commande ${o.number}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        openOrder(o)
                      }}
                    >
                      <Eye className="h-4 w-4" aria-hidden />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Panneau de détail */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
          <SheetHeader className="border-b px-5 py-4 pr-14">
            <SheetTitle className="font-display text-lg font-bold">Commande {selected?.number}</SheetTitle>
            <SheetDescription>Passée le {selected ? formatDateTime(selected.createdAt) : ''}</SheetDescription>
            {selected ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={selected.status} />
                <PaymentBadge status={selected.paymentStatus} />
                <span className="text-xs text-muted-foreground">
                  {PAYMENT_METHODS[selected.paymentMethod]?.label || selected.paymentMethod}
                </span>
              </div>
            ) : null}
          </SheetHeader>

          {selected ? (
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 custom-scrollbar">
              {/* Actions administrateur */}
              <SectionCard title="Actions administrateur">
                <div className="space-y-4">
                  <Field label="Statut de la commande">
                    <Select value={formStatus} onValueChange={setFormStatus}>
                      <SelectTrigger className="w-full" aria-label="Changer le statut de la commande">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_ORDER.map((k) => (
                          <SelectItem key={k} value={k}>
                            {ORDER_STATUS[k].label}
                          </SelectItem>
                        ))}
                        <SelectItem value="annulee">{ORDER_STATUS.annulee.label}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => changePayment('confirme')}
                      disabled={paying || selected.paymentStatus === 'confirme'}
                    >
                      Marquer payée
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => changePayment('rembourse')}
                      disabled={paying || selected.paymentStatus === 'rembourse'}
                    >
                      Rembourser
                    </Button>
                    {selected.paymentStatus !== 'en_attente' ? (
                      <Button size="sm" variant="ghost" onClick={() => changePayment('en_attente')} disabled={paying}>
                        Remettre en attente
                      </Button>
                    ) : null}
                  </div>

                  <Field label="Numéro de suivi transporteur">
                    <Input
                      value={tracking}
                      onChange={(e) => setTracking(e.target.value)}
                      placeholder="Ex : BOL-2024-00841"
                    />
                  </Field>
                  <Field label="Commentaire interne" hint="Visible uniquement par l'atelier.">
                    <Textarea
                      rows={2}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Notes internes sur cette commande…"
                    />
                  </Field>
                  <Field
                    label="Message visible par le client"
                    hint="Ajouté à la chronologie de suivi que consulte le client."
                  >
                    <Textarea
                      rows={2}
                      value={eventMessage}
                      onChange={(e) => setEventMessage(e.target.value)}
                      placeholder="Ex : Votre colis a été confié au transporteur ce matin."
                    />
                  </Field>
                  <Button onClick={saveOrder} disabled={savingOrder}>
                    {savingOrder ? 'Enregistrement…' : 'Enregistrer'}
                  </Button>
                </div>
              </SectionCard>

              {/* Articles */}
              <SectionCard title={`Articles (${selected.items.length})`}>
                <div className="space-y-3">
                  {selected.items.map((item) => {
                    const uploadLinks = Object.values(item.optionAnswers || {}).filter(
                      (v) => typeof v === 'string' && v.startsWith('/uploads/')
                    )
                    return (
                      <div key={item.id} className="rounded-lg border p-3">
                        <div className="flex gap-3">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={`Illustration de ${item.name}`}
                              className="h-14 w-14 shrink-0 rounded-md border object-cover"
                            />
                          ) : (
                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border bg-muted">
                              <ImagePlus className="h-5 w-5 text-muted-foreground" aria-hidden />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-sm font-semibold">{item.name}</p>
                              <p className="text-sm font-bold">{formatXOF(item.lineTotal)}</p>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Quantité : {item.quantity} · Prix unitaire : {formatXOF(item.unitBasePrice)} de base
                              {item.unitVariantPrice > 0
                                ? ` + ${formatXOF(item.unitVariantPrice)} de variantes`
                                : ''}
                              {item.unitCustomizationPrice > 0
                                ? ` + ${formatXOF(item.unitCustomizationPrice)} de personnalisation`
                                : ''}
                            </p>
                            <div className="mt-2">
                              <CustomizationSummary
                                variantSelections={item.variantSelections}
                                optionAnswers={item.optionAnswers}
                                optionLabels={item.optionLabels}
                                variantLabels={item.variantLabels}
                                compact
                              />
                            </div>
                            {uploadLinks.length > 0 ? (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {uploadLinks.map((u) => (
                                  <a
                                    key={u}
                                    href={u}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-md border bg-secondary px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-accent"
                                  >
                                    <FileDown className="h-3.5 w-3.5" aria-hidden /> Fichier client
                                  </a>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </SectionCard>

              {/* Chronologie */}
              <SectionCard title="Chronologie de suivi">
                <OrderTimeline events={selected.events} currentStatus={selected.status} />
              </SectionCard>

              {/* Livraison */}
              <SectionCard title="Livraison et coordonnées">
                <dl className="space-y-2 text-sm">
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">Client :</dt>
                    <dd className="font-medium">{selected.customerName}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">Téléphone :</dt>
                    <dd>
                      <a
                        href={`tel:${selected.customerPhone}`}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden /> {selected.customerPhone}
                      </a>
                    </dd>
                  </div>
                  {selected.customerEmail ? (
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-muted-foreground">E-mail :</dt>
                      <dd>
                        <a
                          href={`mailto:${selected.customerEmail}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden /> {selected.customerEmail}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">Mode :</dt>
                    <dd className="font-medium">
                      {DELIVERY_MODES[selected.deliveryMode] || selected.deliveryMode}
                      {selected.shippingLabel ? ` — ${selected.shippingLabel}` : ''}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">Adresse :</dt>
                    <dd className="font-medium">
                      <span className="inline-flex items-start gap-1">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        {addressParts.length > 0 ? addressParts.join(', ') : 'Non renseignée'}
                      </span>
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">Délai transport :</dt>
                    <dd className="font-medium">
                      {delayLabel(selected.shippingDaysMin, selected.shippingDaysMax)} —{' '}
                      {formatXOF(selected.shippingPrice)}
                    </dd>
                  </div>
                  {selected.deliveryInstructions ? (
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-muted-foreground">Instructions :</dt>
                      <dd className="font-medium">{selected.deliveryInstructions}</dd>
                    </div>
                  ) : null}
                  {selected.trackingNumber ? (
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-muted-foreground">Suivi :</dt>
                      <dd className="font-medium">{selected.trackingNumber}</dd>
                    </div>
                  ) : null}
                </dl>
              </SectionCard>

              {/* Récapitulatif financier */}
              <SectionCard title="Récapitulatif">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Sous-total articles</dt>
                    <dd className="font-medium">{formatXOF(selected.subtotal)}</dd>
                  </div>
                  {selected.customizationTotal > 0 ? (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Dont personnalisation</dt>
                      <dd className="font-medium">{formatXOF(selected.customizationTotal)}</dd>
                    </div>
                  ) : null}
                  {selected.discount > 0 ? (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">
                        Remise{selected.promoCode ? ` (code ${selected.promoCode})` : ''}
                      </dt>
                      <dd className="font-medium text-emerald-700">- {formatXOF(selected.discount)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Livraison</dt>
                    <dd className="font-medium">{formatXOF(selected.shippingPrice)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t pt-2">
                    <dt className="font-semibold">Total payé par le client</dt>
                    <dd className="font-bold">{formatXOF(selected.total)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Fabrication estimée</dt>
                    <dd className="font-medium">{selected.fabricationDays} jour(s)</dd>
                  </div>
                </dl>
                {selected.internalNotes ? (
                  <p className="mt-3 rounded-md bg-secondary p-2.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Note interne : </span>
                    {selected.internalNotes}
                  </p>
                ) : null}
              </SectionCard>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}
