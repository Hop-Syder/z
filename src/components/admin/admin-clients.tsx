'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Package, Search, User } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatXOF, formatDate, formatDateTime } from '@/lib/format'
import { ORDER_STATUS, PAYMENT_STATUS } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== CLIENTS ============================== */

type ClientRow = {
  id: string
  name: string
  email: string
  phone: string
  createdAt: string
  ordersCount: number
  totalSpent: number
  lastOrderAt: string | null
}

type ClientDetail = {
  customer: { id: string; name: string; email: string; phone: string; createdAt: string }
  addresses: { id: string; label: string; country: string; city: string; commune: string; quarter: string; street: string; instructions: string }[]
  orders: { number: string; total: number; status: string; paymentStatus: string; createdAt: string }[]
}

const PAGE_SIZE = 20

export function AdminClients({ onUnauthorized }: AdminSectionProps) {
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [detail, setDetail] = useState<ClientDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchClients = useCallback(
    (search: string, targetPage: number) => {
      api
        .get<{ clients: ClientRow[]; total: number; totalPages: number }>(
          `/api/admin/clients?q=${encodeURIComponent(search)}&page=${targetPage}&pageSize=${PAGE_SIZE}`
        )
        .then((d) => {
          setClients(d.clients)
          setTotal(d.total)
          setTotalPages(d.totalPages)
          setLoading(false)
        })
        .catch((err: unknown) => {
          setLoading(false)
          reportAdminError(err, onUnauthorized, 'Impossible de charger les clients.')
        })
    },
    [onUnauthorized]
  )

  useEffect(() => {
    fetchClients('', 1)
  }, [fetchClients])

  function handleSearchChange(value: string) {
    setQ(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setPage(1)
      fetchClients(value, 1)
    }, 350)
  }

  function changePage(next: number) {
    setLoading(true)
    setPage(next)
    fetchClients(q, next)
  }

  function openDetails(id: string) {
    setDetailLoading(true)
    setDetail(null)
    api
      .get<ClientDetail>(`/api/admin/clients/${id}`)
      .then((d) => {
        setDetail(d)
        setDetailLoading(false)
      })
      .catch((err: unknown) => {
        setDetailLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger la fiche client.')
      })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Clients <span className="text-base font-normal text-muted-foreground">({total} inscrit(s))</span>
        </h2>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={q}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Rechercher un nom, e-mail ou téléphone…"
            aria-label="Rechercher un client"
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Chargement des clients…" />
      ) : clients.length === 0 ? (
        <EmptyState
          title="Aucun client trouvé"
          description="Les comptes créés sur la boutique apparaîtront ici avec leurs commandes."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="overflow-x-auto custom-scrollbar">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Nom</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Téléphone</TableHead>
                  <TableHead>Commandes</TableHead>
                  <TableHead>Total dépensé</TableHead>
                  <TableHead>Dernière commande</TableHead>
                  <TableHead className="pr-4 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="pl-4">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                          <User className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        {c.name || '—'}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{c.email}</TableCell>
                    <TableCell className="text-sm">{c.phone || '—'}</TableCell>
                    <TableCell className="text-sm font-semibold">{c.ordersCount}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm font-semibold">{formatXOF(c.totalSpent)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.lastOrderAt ? formatDate(c.lastOrderAt) : '—'}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button variant="outline" size="sm" onClick={() => openDetails(c.id)}>
                        Détails
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Page {page} sur {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => changePage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" aria-hidden /> Précédent
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>
                  Suivant <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <Dialog open={detailLoading || detail !== null} onOpenChange={(open) => { if (!open) { setDetail(null); setDetailLoading(false) } }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto custom-scrollbar sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Fiche client</DialogTitle>
            <DialogDescription>Contact, adresses et historique de commandes.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <LoadingState label="Chargement de la fiche…" />
          ) : detail ? (
            <div className="space-y-5">
              <section className="rounded-lg border bg-secondary p-4">
                <p className="font-display text-lg font-bold">{detail.customer.name || 'Client sans nom'}</p>
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground inline">E-mail : </dt>
                    <dd className="inline font-medium">{detail.customer.email}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground inline">Téléphone : </dt>
                    <dd className="inline font-medium">{detail.customer.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground inline">Inscrit le : </dt>
                    <dd className="inline font-medium">{formatDate(detail.customer.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground inline">Commandes valides : </dt>
                    <dd className="inline font-medium">
                      {detail.orders.filter((o) => o.status !== 'annulee').length}
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 className="mb-2 font-display text-base font-bold">Adresses</h3>
                {detail.addresses.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    Aucune adresse enregistrée.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {detail.addresses.map((a) => (
                      <li key={a.id} className="rounded-lg border bg-card p-3 text-sm">
                        <p className="inline-flex items-center gap-2 font-medium">
                          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden /> {a.label}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          {[a.street, a.quarter, a.commune, a.city, a.country].filter(Boolean).join(', ')}
                        </p>
                        {a.instructions ? (
                          <p className="mt-1 text-xs text-muted-foreground">Instructions : {a.instructions}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h3 className="mb-2 font-display text-base font-bold">Commandes</h3>
                {detail.orders.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    Aucune commande pour ce client.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border custom-scrollbar">
                    <Table className="min-w-[440px]">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="pl-3">Numéro</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead className="pr-3">Paiement</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detail.orders.map((o) => (
                          <TableRow key={o.number}>
                            <TableCell className="pl-3">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <Package className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {o.number}
                              </span>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                              {formatDateTime(o.createdAt)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-sm font-semibold">{formatXOF(o.total)}</TableCell>
                            <TableCell className="text-sm">
                              <Badge variant="outline" className={ORDER_STATUS[o.status as keyof typeof ORDER_STATUS]?.color || ''}>
                                {ORDER_STATUS[o.status as keyof typeof ORDER_STATUS]?.label || o.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="pr-3 text-sm">
                              {PAYMENT_STATUS[o.paymentStatus as keyof typeof PAYMENT_STATUS]?.label || o.paymentStatus}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Sélectionnez un client pour voir sa fiche.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
