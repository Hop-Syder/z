'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Mail, MessageSquareReply, Paperclip, Phone, Ruler, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatXOF, formatDate } from '@/lib/format'
import { CUSTOM_REQUEST_STATUS } from '@/lib/constants'
import type { CustomRequestDTO } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState, Field, InfoNote, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* --------------------------------- Helpers --------------------------------- */

function RequestStatusBadge({ status }: { status: string }) {
  const meta = CUSTOM_REQUEST_STATUS[status]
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

/* --------------------------------- Composant --------------------------------- */

type AdminRequestsProps = AdminSectionProps & { onChanged?: () => void }

export function AdminRequests({ onUnauthorized, onChanged }: AdminRequestsProps) {
  const [requests, setRequests] = useState<CustomRequestDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  const [dialogReq, setDialogReq] = useState<CustomRequestDTO | null>(null)
  const [formStatus, setFormStatus] = useState('en_cours')
  const [quoteMessage, setQuoteMessage] = useState('')
  const [quotePrice, setQuotePrice] = useState('')
  const [quoteDays, setQuoteDays] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchRequests = useCallback(() => {
    const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : ''
    api
      .get<{ requests: CustomRequestDTO[] }>(`/api/admin/custom-requests${qs}`)
      .then((d) => {
        setRequests(d.requests)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les demandes sur mesure.')
      })
  }, [statusFilter, onUnauthorized])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  function openReply(r: CustomRequestDTO) {
    setDialogReq(r)
    setFormStatus(r.status === 'nouvelle' ? 'en_cours' : r.status)
    setQuoteMessage(r.quoteMessage || '')
    setQuotePrice(r.quotePrice > 0 ? String(r.quotePrice) : '')
    setQuoteDays(r.quoteDays > 0 ? String(r.quoteDays) : '')
  }

  function saveReply() {
    if (!dialogReq) return
    setSaving(true)
    api
      .put<{ ok: boolean; message: string }>(`/api/admin/custom-requests/${dialogReq.id}`, {
        status: formStatus,
        quoteMessage,
        quotePrice: Number(quotePrice) || 0,
        quoteDays: Number(quoteDays) || 0,
      })
      .then((res) => {
        toast.success(res.message || 'Proposition enregistrée.')
        setDialogReq(null)
        fetchRequests()
        onChanged?.()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  return (
    <div className="space-y-4">
      <InfoNote>
        Répondez avec une proposition, un devis et un délai. Le client voit votre proposition dans son espace et peut
        l&apos;accepter pour lancer la commande.
      </InfoNote>

      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger className="w-full bg-card sm:w-64" aria-label="Filtrer les demandes par statut">
          <SelectValue placeholder="Tous les statuts" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les statuts</SelectItem>
          {(Object.keys(CUSTOM_REQUEST_STATUS) as (keyof typeof CUSTOM_REQUEST_STATUS)[]).map((k) => (
            <SelectItem key={k} value={k}>
              {CUSTOM_REQUEST_STATUS[k].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {loading ? (
        <LoadingState label="Chargement des demandes sur mesure…" />
      ) : requests.length === 0 ? (
        <EmptyState
          title="Aucune demande sur mesure"
          description="Les projets envoyés depuis la page « Créons ensemble » apparaîtront ici."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((r) => (
            <Card key={r.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{r.name}</p>
                    <p className="text-xs text-muted-foreground">Reçue le {formatDate(r.createdAt)}</p>
                  </div>
                  <RequestStatusBadge status={r.status} />
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a
                    href={`tel:${r.phone}`}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden /> {r.phone}
                  </a>
                  {r.email ? (
                    <a
                      href={`mailto:${r.email}`}
                      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden /> {r.email}
                    </a>
                  ) : null}
                </div>

                <p className="inline-flex w-fit rounded-full border border-accent bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                  {r.type}
                </p>

                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">{r.description}</p>

                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <dt className="text-muted-foreground">Budget :</dt>
                    <dd className="font-medium">{r.budget || '—'}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Ruler className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <dt className="text-muted-foreground">Dimensions :</dt>
                    <dd className="font-medium">{r.dimensions || '—'}</dd>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <dt className="text-muted-foreground">Date souhaitée :</dt>
                    <dd className="font-medium">{r.desiredDate || '—'}</dd>
                  </div>
                </dl>

                {r.attachments.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {r.attachments.map((a, i) => (
                      <a
                        key={`${a}-${i}`}
                        href={a}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border bg-secondary px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-accent"
                      >
                        <Paperclip className="h-3.5 w-3.5" aria-hidden /> Pièce jointe {i + 1}
                      </a>
                    ))}
                  </div>
                ) : null}

                {r.quoteMessage || r.quotePrice > 0 ? (
                  <div className="rounded-md border border-dashed border-border bg-secondary/60 p-3 text-sm">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Proposition actuelle
                    </p>
                    {r.quoteMessage ? <p className="text-foreground/90">{r.quoteMessage}</p> : null}
                    <p className="mt-1 font-semibold text-foreground">
                      {r.quotePrice > 0 ? `Devis : ${formatXOF(r.quotePrice)}` : ''}
                      {r.quoteDays > 0 ? ` — délai ${r.quoteDays} jour(s)` : ''}
                    </p>
                  </div>
                ) : null}

                <div className="mt-auto pt-1">
                  <Button onClick={() => openReply(r)} className="w-full sm:w-auto">
                    <MessageSquareReply className="h-4 w-4" aria-hidden />
                    {r.status === 'nouvelle' ? 'Répondre' : 'Modifier la proposition'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialogue de réponse */}
      <Dialog open={dialogReq !== null} onOpenChange={(open) => { if (!open) setDialogReq(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Répondre à {dialogReq?.name}</DialogTitle>
            <DialogDescription>
              Indiquez le nouveau statut, votre proposition et le devis. Le client les consulte dans son espace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Statut de la demande">
              <Select value={formStatus} onValueChange={setFormStatus}>
                <SelectTrigger className="w-full" aria-label="Statut de la demande">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CUSTOM_REQUEST_STATUS) as (keyof typeof CUSTOM_REQUEST_STATUS)[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {CUSTOM_REQUEST_STATUS[k].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Message de proposition">
              <Textarea
                rows={4}
                value={quoteMessage}
                onChange={(e) => setQuoteMessage(e.target.value)}
                placeholder="Ex : Bonjour, nous réalisons votre bracelet en cuir naturel avec gravure du prénom…"
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Devis (FCFA)">
                <Input
                  type="number"
                  min="0"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  placeholder="Ex : 25000"
                />
              </Field>
              <Field label="Délai (jours)">
                <Input
                  type="number"
                  min="0"
                  value={quoteDays}
                  onChange={(e) => setQuoteDays(e.target.value)}
                  placeholder="Ex : 10"
                />
              </Field>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogReq(null)} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={saveReply} disabled={saving}>
              {saving ? 'Envoi…' : 'Envoyer la proposition'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
