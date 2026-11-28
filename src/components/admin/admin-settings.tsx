'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  Copy,
  Database,
  Globe,
  Lock,
  Mail,
  Pencil,
  Plus,
  Save,
  Store,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatXOF, formatDate, delayLabel } from '@/lib/format'
import { COUNTRIES, DELIVERY_MODES, SHIPPING_ZONES, COUNTRY_ZONE, citiesForCountry } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  EmptyState,
  Field,
  InfoNote,
  LoadingState,
  reportAdminError,
  Stars,
  type AdminSectionProps,
} from '@/components/admin/admin-shared'

/* ============================== 5. LIVRAISON ============================== */

type ShippingRate = {
  id: string
  country: string
  city: string
  zone: string
  mode: string
  carrier: string
  price: number
  daysMin: number
  daysMax: number
  active: boolean
}

type RateDraft = { country: string; city: string; zone: string; mode: string; carrier: string; price: string; daysMin: string; daysMax: string; active: boolean }

const EMPTY_RATE: RateDraft = { country: '', city: '', zone: '', mode: 'domicile', carrier: '', price: '', daysMin: '2', daysMax: '5', active: true }

const zoneLabel = (id: string) => SHIPPING_ZONES.find((z) => z.id === id)?.label || ''

const zoneByCountry = (country: string) =>
  SHIPPING_ZONES.find((z) => z.id === (COUNTRY_ZONE[country] || ''))?.id || ''

export function AdminShipping({ onUnauthorized }: AdminSectionProps) {
  const [rates, setRates] = useState<ShippingRate[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ShippingRate | null>(null)
  const [draft, setDraft] = useState<RateDraft>(EMPTY_RATE)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ShippingRate | null>(null)

  const fetchRates = useCallback(() => {
    api
      .get<{ rates: ShippingRate[] }>('/api/admin/shipping-rates')
      .then((d) => {
        setRates(d.rates)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les tarifs de livraison.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchRates()
  }, [fetchRates])

  function openCreate() {
    setEditing(null)
    setDraft(EMPTY_RATE)
    setDialogOpen(true)
  }

  function openEdit(r: ShippingRate) {
    setEditing(r)
    setDraft({
      country: r.country,
      city: r.city,
      zone: r.zone || '',
      mode: r.mode || 'domicile',
      carrier: r.carrier,
      price: String(r.price),
      daysMin: String(r.daysMin),
      daysMax: String(r.daysMax),
      active: r.active,
    })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!draft.country.trim()) {
      toast.error('Le pays est requis.')
      return
    }
    const payload = {
      country: draft.country.trim(),
      city: draft.city.trim(),
      zone: draft.zone,
      mode: draft.mode,
      carrier: draft.carrier.trim(),
      price: Number(draft.price) || 0,
      daysMin: Number(draft.daysMin) || 1,
      daysMax: Number(draft.daysMax) || 3,
      active: draft.active,
    }
    setSaving(true)
    const request = editing
      ? api.put(`/api/admin/shipping-rates/${editing.id}`, payload)
      : api.post('/api/admin/shipping-rates', payload)
    request
      .then(() => {
        toast.success(editing ? 'Tarif mis à jour.' : 'Tarif créé.')
        setDialogOpen(false)
        fetchRates()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function toggleActive(r: ShippingRate, active: boolean) {
    api
      .put(`/api/admin/shipping-rates/${r.id}`, { active })
      .then(() => fetchRates())
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function handleDelete() {
    if (!deleteTarget) return
    api
      .del(`/api/admin/shipping-rates/${deleteTarget.id}`)
      .then(() => {
        toast.success('Tarif supprimé.')
        setDeleteTarget(null)
        fetchRates()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Tarifs de livraison</h2>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden /> Nouveau tarif
        </Button>
      </div>

      <InfoNote>
        Ces tarifs alimentent le tunnel de commande du site. Une destination sans tarif actif devient une invitation à
        demander un devis de livraison. Le seuil de livraison offerte se règle dans l&apos;onglet Réglages.
      </InfoNote>

      {loading ? (
        <LoadingState label="Chargement des tarifs…" />
      ) : rates.length === 0 ? (
        <EmptyState
          title="Aucun tarif de livraison"
          description="Ajoutez au moins un tarif pour votre pays principal afin que les clients puissent commander."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table className="min-w-[880px]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Pays</TableHead>
                <TableHead>Ville</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Transporteur</TableHead>
                <TableHead>Prix</TableHead>
                <TableHead>Délais</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rates.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="pl-4 text-sm font-medium">{r.country}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.city || 'Toutes les villes'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{zoneLabel(r.zone) || '—'}</TableCell>
                  <TableCell className="text-sm">{DELIVERY_MODES[r.mode] || r.mode}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.carrier || '—'}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm font-semibold">{formatXOF(r.price)}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {delayLabel(r.daysMin, r.daysMax)}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={r.active}
                      onCheckedChange={(v) => toggleActive(r, v)}
                      aria-label={`Tarif actif : ${r.country} ${r.city}`}
                    />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <div className="inline-flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Modifier le tarif ${r.country} ${r.city}`} onClick={() => openEdit(r)}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Supprimer le tarif ${r.country} ${r.city}`} onClick={() => setDeleteTarget(r)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier le tarif' : 'Nouveau tarif de livraison'}</DialogTitle>
            <DialogDescription>
              Laissez la ville vide pour appliquer le tarif à tout le pays.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Pays *">
                <Input
                  list="countries-shipping"
                  value={draft.country}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      country: e.target.value,
                      // zone déduite automatiquement du pays (modifiable ci-dessous)
                      zone: zoneByCountry(e.target.value) || d.zone,
                    }))
                  }
                  placeholder="Bénin"
                  aria-label="Pays du tarif"
                />
              </Field>
              <Field label="Ville" hint="Vide = tout le pays">
                <Input
                  value={draft.city}
                  onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))}
                  placeholder="Cotonou"
                  aria-label="Ville du tarif"
                  list="cities-shipping"
                />
                <datalist id="cities-shipping">
                  {citiesForCountry(draft.country).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>
            <datalist id="countries-shipping">
              {COUNTRIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <Field label="Zone de référencement">
              <Select
                value={draft.zone}
                onValueChange={(v) => setDraft((d) => ({ ...d, zone: v }))}
              >
                <SelectTrigger className="w-full" aria-label="Zone de référencement du tarif">
                  <SelectValue placeholder="Zone déduite du pays" />
                </SelectTrigger>
                <SelectContent>
                  {SHIPPING_ZONES.map((z) => (
                    <SelectItem key={z.id} value={z.id}>
                      {z.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Mode de livraison">
                <Select value={draft.mode} onValueChange={(v) => setDraft((d) => ({ ...d, mode: v }))}>
                  <SelectTrigger className="w-full" aria-label="Mode de livraison">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(DELIVERY_MODES) as (keyof typeof DELIVERY_MODES)[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {DELIVERY_MODES[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Transporteur">
                <Input
                  value={draft.carrier}
                  onChange={(e) => setDraft((d) => ({ ...d, carrier: e.target.value }))}
                  placeholder="Ex : ABC Express"
                  aria-label="Transporteur"
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Prix (FCFA)">
                <Input type="number" min="0" value={draft.price} onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))} />
              </Field>
              <Field label="Délai min (j)">
                <Input type="number" min="0" value={draft.daysMin} onChange={(e) => setDraft((d) => ({ ...d, daysMin: e.target.value }))} />
              </Field>
              <Field label="Délai max (j)">
                <Input type="number" min="0" value={draft.daysMax} onChange={(e) => setDraft((d) => ({ ...d, daysMax: e.target.value }))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={draft.active} onCheckedChange={(v) => setDraft((d) => ({ ...d, active: v }))} aria-label="Tarif actif" />
              Tarif actif (proposé aux clients)
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce tarif ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le tarif « {deleteTarget?.country} {deleteTarget?.city ? `— ${deleteTarget.city}` : ''} » ne sera plus
              proposé aux clients lors du paiement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ============================== 6. CODES PROMO ============================== */

type Promo = {
  id: string
  code: string
  type: string
  value: number
  minAmount: number
  active: boolean
  maxUses: number
  uses: number
  expiresAt: string | null
}

type PromoDraft = { code: string; type: string; value: string; minAmount: string; maxUses: string; expiresAt: string; active: boolean }

const EMPTY_PROMO: PromoDraft = { code: '', type: 'percent', value: '', minAmount: '0', maxUses: '0', expiresAt: '', active: true }

export function AdminPromos({ onUnauthorized }: AdminSectionProps) {
  const [promos, setPromos] = useState<Promo[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Promo | null>(null)
  const [draft, setDraft] = useState<PromoDraft>(EMPTY_PROMO)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Promo | null>(null)

  const fetchPromos = useCallback(() => {
    api
      .get<{ promos: Promo[] }>('/api/admin/promos')
      .then((d) => {
        setPromos(d.promos)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les codes promo.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchPromos()
  }, [fetchPromos])

  function openCreate() {
    setEditing(null)
    setDraft(EMPTY_PROMO)
    setDialogOpen(true)
  }

  function openEdit(p: Promo) {
    setEditing(p)
    setDraft({
      code: p.code,
      type: p.type,
      value: String(p.value),
      minAmount: String(p.minAmount),
      maxUses: String(p.maxUses),
      expiresAt: p.expiresAt ? p.expiresAt.slice(0, 10) : '',
      active: p.active,
    })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!draft.code.trim()) {
      toast.error('Le code est requis.')
      return
    }
    const value = Number(draft.value)
    if (!draft.value || !Number.isFinite(value) || value <= 0) {
      toast.error('La valeur de la remise est requise.')
      return
    }
    if (draft.type === 'percent' && value > 100) {
      toast.error('Une remise en pourcentage ne peut pas dépasser 100 %.')
      return
    }
    const payload = {
      code: draft.code.trim().toUpperCase(),
      type: draft.type,
      value,
      minAmount: Number(draft.minAmount) || 0,
      maxUses: Number(draft.maxUses) || 0,
      expiresAt: draft.expiresAt ? new Date(draft.expiresAt).toISOString() : null,
      active: draft.active,
    }
    setSaving(true)
    const request = editing ? api.put(`/api/admin/promos/${editing.id}`, payload) : api.post('/api/admin/promos', payload)
    request
      .then(() => {
        toast.success(editing ? 'Code promo mis à jour.' : 'Code promo créé.')
        setDialogOpen(false)
        fetchPromos()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function toggleActive(p: Promo, active: boolean) {
    api
      .put(`/api/admin/promos/${p.id}`, { active })
      .then(() => fetchPromos())
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function handleDelete() {
    if (!deleteTarget) return
    api
      .del(`/api/admin/promos/${deleteTarget.id}`)
      .then(() => {
        toast.success('Code promo supprimé.')
        setDeleteTarget(null)
        fetchPromos()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function discountLabel(p: Promo) {
    return p.type === 'fixed' ? `- ${formatXOF(p.value)}` : `- ${p.value} %`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Codes promo</h2>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden /> Nouveau code
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Chargement des codes promo…" />
      ) : promos.length === 0 ? (
        <EmptyState
          title="Aucun code promo"
          description="Créez des codes pour fidéliser vos clients ou lancer des offres saisonnières."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Code</TableHead>
                <TableHead>Réduction</TableHead>
                <TableHead>Minimum d&apos;achat</TableHead>
                <TableHead>Utilisations</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Expiration</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promos.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="pl-4">
                    <Badge variant="outline" className="font-mono font-bold">
                      {p.code}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm font-semibold text-primary">{discountLabel(p)}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {p.minAmount > 0 ? formatXOF(p.minAmount) : 'Aucun'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {p.uses} {p.maxUses > 0 ? `/ ${p.maxUses}` : '(illimité)'}
                  </TableCell>
                  <TableCell>
                    <Switch checked={p.active} onCheckedChange={(v) => toggleActive(p, v)} aria-label={`Code actif : ${p.code}`} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {p.expiresAt ? formatDate(p.expiresAt) : '—'}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <div className="inline-flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Modifier le code ${p.code}`} onClick={() => openEdit(p)}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Supprimer le code ${p.code}`} onClick={() => setDeleteTarget(p)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier le code promo' : 'Nouveau code promo'}</DialogTitle>
            <DialogDescription>
              Le code est transformé en majuscules. Utilisations à 0 = illimité, expiration vide = sans limite de date.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Code *">
                <Input
                  value={draft.code}
                  onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))}
                  placeholder="BIENVENUE10"
                  className="font-mono uppercase"
                  aria-label="Code promo"
                />
              </Field>
              <Field label="Type de remise">
                <Select value={draft.type} onValueChange={(v) => setDraft((d) => ({ ...d, type: v }))}>
                  <SelectTrigger className="w-full" aria-label="Type de remise">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Pourcentage (%)</SelectItem>
                    <SelectItem value="fixed">Montant fixe (FCFA)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label={draft.type === 'percent' ? 'Valeur (%) *' : 'Valeur (FCFA) *'}>
                <Input type="number" min="0" value={draft.value} onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))} />
              </Field>
              <Field label="Minimum d'achat (FCFA)">
                <Input type="number" min="0" value={draft.minAmount} onChange={(e) => setDraft((d) => ({ ...d, minAmount: e.target.value }))} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Utilisations maximales" hint="0 = illimité">
                <Input type="number" min="0" value={draft.maxUses} onChange={(e) => setDraft((d) => ({ ...d, maxUses: e.target.value }))} />
              </Field>
              <Field label="Expiration">
                <Input type="date" value={draft.expiresAt} onChange={(e) => setDraft((d) => ({ ...d, expiresAt: e.target.value }))} aria-label="Date d'expiration" />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={draft.active} onCheckedChange={(v) => setDraft((d) => ({ ...d, active: v }))} aria-label="Code actif" />
              Code actif
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce code promo ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le code « {deleteTarget?.code} » ne pourra plus être utilisé dans le panier.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ========================= 7. AVIS & TÉMOIGNAGES ========================= */

type AdminReview = {
  id: string
  productId: string | null
  productName: string
  name: string
  rating: number
  text: string
  approved: boolean
  createdAt: string
}

type AdminTestimonial = {
  id: string
  name: string
  city: string
  rating: number
  text: string
  product: string
  approved: boolean
  featured: boolean
  createdAt: string
}

type TestimonialDraft = { name: string; city: string; rating: string; text: string; product: string; approved: boolean; featured: boolean }

const EMPTY_TESTIMONIAL: TestimonialDraft = { name: '', city: '', rating: '5', text: '', product: '', approved: true, featured: false }

const RATING_LABELS: Record<string, string> = {
  '5': '5 — Excellent',
  '4': '4 — Très bien',
  '3': '3 — Bien',
  '2': '2 — Moyen',
  '1': '1 — À améliorer',
}

export function AdminReviews({ onUnauthorized }: AdminSectionProps) {
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [testimonials, setTestimonials] = useState<AdminTestimonial[]>([])
  const [testimonialsLoading, setTestimonialsLoading] = useState(true)

  const [testimonialDialogOpen, setTestimonialDialogOpen] = useState(false)
  const [editingTestimonial, setEditingTestimonial] = useState<AdminTestimonial | null>(null)
  const [tDraft, setTDraft] = useState<TestimonialDraft>(EMPTY_TESTIMONIAL)
  const [tSaving, setTSaving] = useState(false)
  const [reviewDeleteTarget, setReviewDeleteTarget] = useState<AdminReview | null>(null)
  const [testimonialDeleteTarget, setTestimonialDeleteTarget] = useState<AdminTestimonial | null>(null)

  const fetchReviews = useCallback(() => {
    api
      .get<{ reviews: AdminReview[] }>('/api/admin/reviews')
      .then((d) => {
        setReviews(d.reviews)
        setReviewsLoading(false)
      })
      .catch((err: unknown) => {
        setReviewsLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les avis.')
      })
  }, [onUnauthorized])

  const fetchTestimonials = useCallback(() => {
    api
      .get<{ testimonials: AdminTestimonial[] }>('/api/admin/testimonials')
      .then((d) => {
        setTestimonials(d.testimonials)
        setTestimonialsLoading(false)
      })
      .catch((err: unknown) => {
        setTestimonialsLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les témoignages.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchReviews()
    fetchTestimonials()
  }, [fetchReviews, fetchTestimonials])

  function setReviewApproved(r: AdminReview, approved: boolean) {
    api
      .put(`/api/admin/reviews/${r.id}`, { approved })
      .then(() => {
        toast.success(approved ? 'Avis approuvé : il est désormais visible sur la fiche produit.' : 'Avis masqué de la boutique.')
        fetchReviews()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function handleDeleteReview() {
    if (!reviewDeleteTarget) return
    api
      .del(`/api/admin/reviews/${reviewDeleteTarget.id}`)
      .then(() => {
        toast.success('Avis supprimé.')
        setReviewDeleteTarget(null)
        fetchReviews()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function setTestimonialFlag(t: AdminTestimonial, patch: { approved?: boolean; featured?: boolean }) {
    api
      .put(`/api/admin/testimonials/${t.id}`, patch)
      .then(() => fetchTestimonials())
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function openTestimonialCreate() {
    setEditingTestimonial(null)
    setTDraft(EMPTY_TESTIMONIAL)
    setTestimonialDialogOpen(true)
  }

  function openTestimonialEdit(t: AdminTestimonial) {
    setEditingTestimonial(t)
    setTDraft({ name: t.name, city: t.city, rating: String(t.rating), text: t.text, product: t.product, approved: t.approved, featured: t.featured })
    setTestimonialDialogOpen(true)
  }

  function handleSaveTestimonial() {
    if (!tDraft.name.trim() || !tDraft.text.trim()) {
      toast.error('Le nom et le texte du témoignage sont requis.')
      return
    }
    const payload = {
      name: tDraft.name.trim(),
      city: tDraft.city.trim(),
      rating: Number(tDraft.rating) || 5,
      text: tDraft.text,
      product: tDraft.product.trim(),
      approved: tDraft.approved,
      featured: tDraft.featured,
    }
    setTSaving(true)
    const request = editingTestimonial
      ? api.put(`/api/admin/testimonials/${editingTestimonial.id}`, payload)
      : api.post('/api/admin/testimonials', payload)
    request
      .then(() => {
        toast.success(editingTestimonial ? 'Témoignage mis à jour.' : 'Témoignage ajouté.')
        setTestimonialDialogOpen(false)
        fetchTestimonials()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setTSaving(false))
  }

  function handleDeleteTestimonial() {
    if (!testimonialDeleteTarget) return
    api
      .del(`/api/admin/testimonials/${testimonialDeleteTarget.id}`)
      .then(() => {
        toast.success('Témoignage supprimé.')
        setTestimonialDeleteTarget(null)
        fetchTestimonials()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  return (
    <div className="space-y-8">
      {/* -------- Avis produits -------- */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">Avis produits</h2>
        {reviewsLoading ? (
          <LoadingState label="Chargement des avis…" />
        ) : reviews.length === 0 ? (
          <EmptyState title="Aucun avis produit" description="Les avis laissés par les clients apparaîtront ici pour validation." />
        ) : (
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Produit</TableHead>
                  <TableHead>Auteur</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead>Avis</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviews.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-4">
                      <span className="block max-w-[180px] truncate text-sm font-medium">{r.productName}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                    </TableCell>
                    <TableCell className="text-sm">{r.name}</TableCell>
                    <TableCell>
                      <Stars rating={r.rating} />
                    </TableCell>
                    <TableCell>
                      <p className="max-w-[280px] text-sm text-muted-foreground">{r.text}</p>
                    </TableCell>
                    <TableCell>
                      {r.approved ? (
                        <Badge className="border-emerald-300 bg-emerald-100 text-emerald-800" variant="outline">
                          Approuvé
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-300 bg-amber-100 text-amber-800">
                          En attente
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <div className="inline-flex justify-end gap-1">
                        {r.approved ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReviewApproved(r, false)}
                            aria-label={`Rejeter l'avis de ${r.name}`}
                          >
                            <X className="h-4 w-4" aria-hidden /> Rejeter
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReviewApproved(r, true)}
                            aria-label={`Approuver l'avis de ${r.name}`}
                          >
                            <Check className="h-4 w-4 text-emerald-700" aria-hidden /> Approuver
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Supprimer l'avis de ${r.name}`}
                          onClick={() => setReviewDeleteTarget(r)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* -------- Témoignages -------- */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Témoignages</h2>
          <Button onClick={openTestimonialCreate}>
            <Plus className="h-4 w-4" aria-hidden /> Ajouter un témoignage
          </Button>
        </div>
        {testimonialsLoading ? (
          <LoadingState label="Chargement des témoignages…" />
        ) : testimonials.length === 0 ? (
          <EmptyState
            title="Aucun témoignage"
            description="Ajoutez les retours de vos clients pour rassurer les visiteurs du site."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {testimonials.map((t) => (
              <Card key={t.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {t.name}
                        {t.city ? <span className="font-normal text-muted-foreground"> — {t.city}</span> : null}
                      </p>
                      <Stars rating={t.rating} className="mt-0.5" />
                    </div>
                    {t.featured ? (
                      <Badge className="border-amber-300 bg-amber-100 text-amber-800" variant="outline">
                        À la une
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-foreground/90">{t.text}</p>
                  {t.product ? <p className="text-xs text-muted-foreground">À propos de : {t.product}</p> : null}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-xs">
                        <Switch
                          checked={t.approved}
                          onCheckedChange={(v) => setTestimonialFlag(t, { approved: v })}
                          aria-label={`Témoignage approuvé : ${t.name}`}
                        />
                        Approuvé
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <Switch
                          checked={t.featured}
                          onCheckedChange={(v) => setTestimonialFlag(t, { featured: v })}
                          aria-label={`Témoignage à la une : ${t.name}`}
                        />
                        À la une
                      </label>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Modifier le témoignage de ${t.name}`} onClick={() => openTestimonialEdit(t)}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Supprimer le témoignage de ${t.name}`} onClick={() => setTestimonialDeleteTarget(t)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Dialogue témoignage */}
      <Dialog open={testimonialDialogOpen} onOpenChange={setTestimonialDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingTestimonial ? 'Modifier le témoignage' : 'Nouveau témoignage'}</DialogTitle>
            <DialogDescription>
              Les témoignages approuvés s&apos;affichent sur la page d&apos;accueil de la boutique.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nom *">
                <Input value={tDraft.name} onChange={(e) => setTDraft((d) => ({ ...d, name: e.target.value }))} placeholder="Ex : Awa D." />
              </Field>
              <Field label="Ville">
                <Input value={tDraft.city} onChange={(e) => setTDraft((d) => ({ ...d, city: e.target.value }))} placeholder="Ex : Cotonou" />
              </Field>
            </div>
            <Field label="Note">
              <Select value={tDraft.rating} onValueChange={(v) => setTDraft((d) => ({ ...d, rating: v }))}>
                <SelectTrigger className="w-full" aria-label="Note du témoignage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['5', '4', '3', '2', '1'].map((k) => (
                    <SelectItem key={k} value={k}>
                      {RATING_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Témoignage *">
              <Textarea
                rows={4}
                value={tDraft.text}
                onChange={(e) => setTDraft((d) => ({ ...d, text: e.target.value }))}
                placeholder="Le colis est arrivé magnifiquement emballé, la gravure est superbe…"
              />
            </Field>
            <Field label="Produit concerné">
              <Input value={tDraft.product} onChange={(e) => setTDraft((d) => ({ ...d, product: e.target.value }))} placeholder="Ex : Bracelet cuir gravé" />
            </Field>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={tDraft.approved} onCheckedChange={(v) => setTDraft((d) => ({ ...d, approved: v }))} aria-label="Témoignage approuvé" />
                Approuvé (visible)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={tDraft.featured} onCheckedChange={(v) => setTDraft((d) => ({ ...d, featured: v }))} aria-label="Témoignage à la une" />
                À la une
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestimonialDialogOpen(false)} disabled={tSaving}>
              Annuler
            </Button>
            <Button onClick={handleSaveTestimonial} disabled={tSaving}>
              {tSaving ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={reviewDeleteTarget !== null} onOpenChange={(open) => { if (!open) setReviewDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cet avis ?</AlertDialogTitle>
            <AlertDialogDescription>
              L&apos;avis de « {reviewDeleteTarget?.name} » sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReview}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={testimonialDeleteTarget !== null} onOpenChange={(open) => { if (!open) setTestimonialDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce témoignage ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le témoignage de « {testimonialDeleteTarget?.name} » sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTestimonial}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ============================== 8. NEWSLETTER ============================== */

type Subscriber = { id: string; email: string; createdAt: string }

export function AdminNewsletter({ onUnauthorized }: AdminSectionProps) {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSubscribers = useCallback(() => {
    api
      .get<{ subscribers: Subscriber[] }>('/api/admin/newsletter')
      .then((d) => {
        setSubscribers(d.subscribers)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les inscrits.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchSubscribers()
  }, [fetchSubscribers])

  function copyAllEmails() {
    if (subscribers.length === 0) return
    const emails = subscribers.map((s) => s.email).join(', ')
    navigator.clipboard
      .writeText(emails)
      .then(() => toast.success(`${subscribers.length} adresse(s) e-mail copiée(s) dans le presse-papiers.`))
      .catch(() => toast.error('Copie impossible dans ce navigateur.'))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Newsletter <span className="text-base font-normal text-muted-foreground">({subscribers.length} inscrit(s))</span>
        </h2>
        <Button variant="secondary" onClick={copyAllEmails} disabled={subscribers.length === 0}>
          <Copy className="h-4 w-4" aria-hidden /> Copier tous les e-mails
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Chargement des inscrits…" />
      ) : subscribers.length === 0 ? (
        <EmptyState
          title="Aucun inscrit"
          description="Les visiteurs qui s'inscrivent depuis le pied de page du site apparaîtront ici."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table className="min-w-[420px]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">E-mail</TableHead>
                <TableHead className="pr-4">Inscrit le</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscribers.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="pl-4">
                    <span className="inline-flex items-center gap-2 text-sm">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {s.email}
                    </span>
                  </TableCell>
                  <TableCell className="pr-4 text-sm text-muted-foreground">{formatDate(s.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

/* ============================== 9. RÉGLAGES ============================== */

type PasswordForm = { current: string; next: string; confirm: string }

const EMPTY_PASSWORD: PasswordForm = { current: '', next: '', confirm: '' }

/** Télécharge la sauvegarde JSON de la base (super administrateur). */
function downloadBackup() {
  fetch('/api/admin/backup', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        toast.error(data?.error || 'Sauvegarde impossible.')
        return
      }
      const blob = await res.blob()
      const header = res.headers.get('Content-Disposition') || ''
      const match = header.match(/filename="?([^";]+)"?/)
      const filename = match?.[1] || `alixco-backup-${new Date().toISOString().slice(0, 10)}.json`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('Sauvegarde téléchargée.')
    })
    .catch(() => toast.error('Sauvegarde impossible. Veuillez réessayer.'))
}

function BackupCard() {
  return (
    <SettingsCard
      title="Sauvegarde & données"
      description="Export complet de la boutique au format JSON."
      icon={<Database className="h-5 w-5" aria-hidden />}
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        Téléchargez une copie intégrale des données : produits, commandes, clients, contenus et réglages. La restauration
        s&apos;effectue via la base de données (PostgreSQL) par un technicien — gardez chaque sauvegarde en lieu sûr.
      </p>
      <p className="text-sm leading-relaxed text-muted-foreground">
        La journalisation des actions sensibles est active (Journal d&apos;audit) : connexions, modifications de contenus,
        gestion des administrateurs et téléchargements de sauvegarde sont tracés.
      </p>
      <div>
        <Button variant="secondary" onClick={downloadBackup}>
          <Database className="h-4 w-4" aria-hidden /> Télécharger la sauvegarde (JSON)
        </Button>
      </div>
    </SettingsCard>
  )
}

const SETTING_DEFAULTS: Record<string, string> = {
  facebookUrl: '',
  instagramUrl: '',
  whatsappNumber: '',
  contactEmail: '',
  contactPhone: '',
  shopAddress: '',
  announcement: '',
  mobileMoneyInfo: '',
  bankTransferInfo: '',
  codEnabled: 'false',
  cardsEnabled: 'false',
  freeShippingThreshold: '0',
  freeShippingCountry: '',
  demoData: 'false',
}

function SettingsCard({ title, description, icon, children }: { title: string; description?: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            {icon}
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">{title}</h2>
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </div>
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

export function AdminSettings({ onUnauthorized, role }: AdminSectionProps & { role?: string }) {
  const [form, setForm] = useState<Record<string, string>>(SETTING_DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pwd, setPwd] = useState<PasswordForm>(EMPTY_PASSWORD)
  const [pwdSaving, setPwdSaving] = useState(false)

  const fetchSettings = useCallback(() => {
    api
      .get<{ settings: Record<string, string> }>('/api/admin/settings')
      .then((d) => {
        setForm((f) => ({ ...f, ...d.settings }))
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les réglages.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function handleSave() {
    setSaving(true)
    api
      .put<{ ok: boolean; message: string }>('/api/admin/settings', form)
      .then((res) => {
        toast.success(res.message || 'Réglages enregistrés.')
        fetchSettings()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function handleChangePassword() {
    if (!pwd.current || !pwd.next) {
      toast.error('Veuillez saisir le mot de passe actuel et le nouveau mot de passe.')
      return
    }
    if (pwd.next.length < 8) {
      toast.error('Le nouveau mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (pwd.next !== pwd.confirm) {
      toast.error('La confirmation ne correspond pas au nouveau mot de passe.')
      return
    }
    setPwdSaving(true)
    api
      .post<{ ok: boolean; message: string }>('/api/admin/password', { currentPassword: pwd.current, newPassword: pwd.next })
      .then((res) => {
        toast.success(res.message || 'Mot de passe mis à jour.')
        setPwd(EMPTY_PASSWORD)
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
      .finally(() => setPwdSaving(false))
  }

  if (loading) {
    return <LoadingState label="Chargement des réglages…" />
  }

  return (
    <div className="space-y-4">
      <SettingsCard title="Identité et contact" description="Informations affichées sur le site public." icon={<Store className="h-5 w-5" aria-hidden />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Adresse de l'atelier">
            <Input value={form.shopAddress} onChange={(e) => set('shopAddress', e.target.value)} placeholder="Ex : Cotonou, Bénin" />
          </Field>
          <Field label="E-mail de contact">
            <Input value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} placeholder="contact@alixco-luxe.com" />
          </Field>
          <Field label="Téléphone de contact">
            <Input value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} placeholder="+229 01 00 00 00 00" />
          </Field>
          <Field label="Bandeau d'annonce" hint="Affiché en haut du site. Laisser vide pour le masquer.">
            <Input value={form.announcement} onChange={(e) => set('announcement', e.target.value)} placeholder="Ex : Livraison offerte dès 50 000 FCFA" />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title="Réseaux sociaux et WhatsApp" description="Liens affichés dans le pied de page et boutons flottants." icon={<Globe className="h-5 w-5" aria-hidden />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Page Facebook">
            <Input value={form.facebookUrl} onChange={(e) => set('facebookUrl', e.target.value)} placeholder="https://facebook.com/…" />
          </Field>
          <Field label="Profil Instagram">
            <Input value={form.instagramUrl} onChange={(e) => set('instagramUrl', e.target.value)} placeholder="https://instagram.com/…" />
          </Field>
        </div>
        <Field
          label="Numéro WhatsApp"
          hint="Numéro international sans + ni espaces, ex : 22900000000. Laisser vide masque les boutons WhatsApp du site."
        >
          <Input value={form.whatsappNumber} onChange={(e) => set('whatsappNumber', e.target.value)} placeholder="22900000000" />
        </Field>
      </SettingsCard>

      <SettingsCard title="Paiement" description="Instructions affichées à l'étape paiement du tunnel de commande." icon={<Wallet className="h-5 w-5" aria-hidden />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instructions Mobile Money">
            <Textarea
              rows={3}
              value={form.mobileMoneyInfo}
              onChange={(e) => set('mobileMoneyInfo', e.target.value)}
              placeholder="Numéros MTN MoMo / Moov Money, nom du bénéficiaire…"
            />
          </Field>
          <Field label="Instructions virement bancaire">
            <Textarea
              rows={3}
              value={form.bankTransferInfo}
              onChange={(e) => set('bankTransferInfo', e.target.value)}
              placeholder="IBAN, banque, nom du compte…"
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.codEnabled === 'true'} onCheckedChange={(v) => set('codEnabled', v ? 'true' : 'false')} aria-label="Paiement à la livraison" />
            Paiement à la livraison
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.cardsEnabled === 'true'} onCheckedChange={(v) => set('cardsEnabled', v ? 'true' : 'false')} aria-label="Paiement par carte bancaire" />
            Carte bancaire
          </label>
        </div>
      </SettingsCard>

      <SettingsCard title="Livraison offerte" description="Seuil de panier à partir duquel la livraison est offerte." icon={<Truck className="h-5 w-5" aria-hidden />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Seuil (FCFA)" hint="0 = livraison offerte désactivée.">
            <Input
              type="number"
              min="0"
              value={form.freeShippingThreshold}
              onChange={(e) => set('freeShippingThreshold', e.target.value)}
              placeholder="Ex : 50000"
            />
          </Field>
          <Field label="Pays concerné" hint="Vide = tous les pays desservis.">
            <Input
              list="countries-settings"
              value={form.freeShippingCountry}
              onChange={(e) => set('freeShippingCountry', e.target.value)}
              placeholder="Ex : Bénin"
              aria-label="Pays de la livraison offerte"
            />
            <datalist id="countries-settings">
              {COUNTRIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title="Données de démonstration" description="Contenu d'exemple fourni au démarrage de la boutique." icon={<Database className="h-5 w-5" aria-hidden />}>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={form.demoData === 'true'} onCheckedChange={(v) => set('demoData', v ? 'true' : 'false')} aria-label="Données de démonstration" />
          Données de démonstration actives
        </label>
        <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          Attention : remplacez les produits de démonstration par vos vraies créations dans l&apos;onglet Produits avant
          le lancement.
        </p>
      </SettingsCard>

      {role === 'super_admin' ? <BackupCard /> : null}

      <SettingsCard title="Sécurité" description="Mot de passe de connexion à cet espace d'administration." icon={<Lock className="h-5 w-5" aria-hidden />}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Mot de passe actuel">
            <Input type="password" value={pwd.current} onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))} autoComplete="current-password" />
          </Field>
          <Field label="Nouveau mot de passe" hint="8 caractères minimum.">
            <Input type="password" value={pwd.next} onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))} autoComplete="new-password" />
          </Field>
          <Field label="Confirmation">
            <Input type="password" value={pwd.confirm} onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))} autoComplete="new-password" />
          </Field>
        </div>
        <div>
          <Button variant="secondary" onClick={handleChangePassword} disabled={pwdSaving}>
            {pwdSaving ? 'Modification…' : 'Changer le mot de passe'}
          </Button>
        </div>
      </SettingsCard>

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="shadow-lg">
          {saving ? (
            'Enregistrement…'
          ) : (
            <>
              <Save className="h-4 w-4" aria-hidden /> Enregistrer les réglages
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
