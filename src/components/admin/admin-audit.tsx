'use client'

import { useCallback, useEffect, useState } from 'react'
import { Filter, RefreshCw, ScrollText } from 'lucide-react'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== JOURNAL D'AUDIT ============================== */

type AuditEntry = {
  id: string
  actor: string
  action: string
  target: string
  detail: string
  createdAt: string
}

const ACTION_LABELS: Record<string, string> = {
  login: 'Connexion',
  media_upload: 'Import de média',
  media_update: 'Modification de média',
  media_delete: 'Suppression de média',
  page_create: 'Création de page',
  page_update: 'Modification de page',
  page_delete: 'Suppression de page',
  pages_import: 'Import des pages par défaut',
  user_create: 'Création administrateur',
  user_update: 'Modification administrateur',
  user_delete: 'Suppression administrateur',
  payments_update: 'Modification paiements',
  home_update: "Modification page d'accueil",
  backup_download: 'Téléchargement de sauvegarde',
}

export function AdminAudit({ onUnauthorized }: AdminSectionProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [actions, setActions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('all')

  const fetchEntries = useCallback(
    (filterActor: string, filterAction: string) => {
      const params = new URLSearchParams()
      if (filterActor.trim()) params.set('actor', filterActor.trim())
      if (filterAction && filterAction !== 'all') params.set('action', filterAction)
      api
        .get<{ entries: AuditEntry[]; actions: string[] }>(`/api/admin/audit?${params.toString()}`)
        .then((d) => {
          setEntries(d.entries)
          setActions(d.actions)
          setLoading(false)
        })
        .catch((err: unknown) => {
          setLoading(false)
          reportAdminError(err, onUnauthorized, 'Impossible de charger le journal.')
        })
    },
    [onUnauthorized]
  )

  useEffect(() => {
    fetchEntries('', 'all')
  }, [fetchEntries])

  function applyFilters() {
    setLoading(true)
    fetchEntries(actor, action)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Journal d&apos;audit <span className="text-base font-normal text-muted-foreground">({entries.length} entrée(s))</span>
        </h2>
        <Button
          variant="outline"
          onClick={() => {
            setLoading(true)
            fetchEntries(actor, action)
          }}
        >
          <RefreshCw className="h-4 w-4" aria-hidden /> Actualiser
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
        <div className="w-full max-w-[200px] space-y-1.5">
          <label htmlFor="audit-actor" className="text-sm font-medium">Utilisateur</label>
          <Input
            id="audit-actor"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            placeholder="Identifiant…"
          />
        </div>
        <div className="w-full max-w-[240px] space-y-1.5">
          <label htmlFor="audit-action" className="text-sm font-medium">Action</label>
          <Select value={action} onValueChange={(v) => setAction(v)}>
            <SelectTrigger id="audit-action" aria-label="Filtrer par action">
              <SelectValue placeholder="Toutes les actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les actions</SelectItem>
              {actions.map((a) => (
                <SelectItem key={a} value={a}>
                  {ACTION_LABELS[a] || a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="secondary" onClick={applyFilters}>
          <Filter className="h-4 w-4" aria-hidden /> Filtrer
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Chargement du journal…" />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Aucune entrée"
          description="Les actions sensibles (connexions, modifications de contenus, sauvegardes) apparaîtront ici."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="overflow-x-auto custom-scrollbar">
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Date</TableHead>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Cible</TableHead>
                  <TableHead className="pr-4">Détail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap pl-4 text-sm text-muted-foreground">{formatDateTime(e.createdAt)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2 text-sm font-medium">
                        <ScrollText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {e.actor}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{ACTION_LABELS[e.action] || e.action}</TableCell>
                    <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground" title={e.target}>{e.target || '—'}</TableCell>
                    <TableCell className="max-w-[260px] truncate pr-4 text-sm text-muted-foreground" title={e.detail}>{e.detail || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
