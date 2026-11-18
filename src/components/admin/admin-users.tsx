'use client'

import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { ADMIN_ROLES, roleLabel } from '@/lib/admin-permissions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import { EmptyState, Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== ADMINISTRATEURS ============================== */

type AdminUserRow = {
  id: string
  username: string
  name: string
  role: string
  createdAt: string
}

type UserDraft = { username: string; name: string; role: string; password: string }

const EMPTY_DRAFT: UserDraft = { username: '', name: '', role: 'catalogue', password: '' }

export function AdminUsers({ onUnauthorized }: AdminSectionProps) {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUserRow | null>(null)
  const [draft, setDraft] = useState<UserDraft>(EMPTY_DRAFT)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null)

  const fetchUsers = useCallback(() => {
    api
      .get<{ users: AdminUserRow[] }>('/api/admin/users')
      .then((d) => {
        setUsers(d.users)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les administrateurs.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  function openCreate() {
    setEditing(null)
    setDraft(EMPTY_DRAFT)
    setDialogOpen(true)
  }

  function openEdit(u: AdminUserRow) {
    setEditing(u)
    setDraft({ username: u.username, name: u.name, role: u.role, password: '' })
    setDialogOpen(true)
  }

  function handleSave() {
    if (!editing) {
      if (!draft.username.trim()) {
        toast.error("L'identifiant est requis.")
        return
      }
      if (draft.password.length < 6) {
        toast.error('Le mot de passe doit contenir au moins 6 caractères.')
        return
      }
    }
    setSaving(true)
    const request = editing
      ? api.put(`/api/admin/users/${editing.id}`, {
          name: draft.name,
          role: draft.role,
          ...(draft.password ? { password: draft.password } : {}),
        })
      : api.post('/api/admin/users', draft)
    request
      .then(() => {
        toast.success(editing ? 'Administrateur mis à jour.' : 'Administrateur créé.')
        setDialogOpen(false)
        fetchUsers()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function handleDelete() {
    if (!deleteTarget) return
    api
      .del(`/api/admin/users/${deleteTarget.id}`)
      .then(() => {
        toast.success('Administrateur supprimé.')
        setDeleteTarget(null)
        fetchUsers()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  if (loading) {
    return <LoadingState label="Chargement des administrateurs…" />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Administrateurs <span className="text-base font-normal text-muted-foreground">({users.length})</span>
        </h2>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden /> Nouvel administrateur
        </Button>
      </div>

      <p className="rounded-lg border border-dashed bg-card px-4 py-3 text-sm text-muted-foreground">
        Chaque administrateur ne voit que les sections autorisées par son rôle. Les permissions sont vérifiées côté serveur
        sur toutes les routes de gestion.
      </p>

      {users.length === 0 ? (
        <EmptyState title="Aucun administrateur" description="Créez des comptes pour déléguer la gestion de la boutique." />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="overflow-x-auto custom-scrollbar">
            <Table className="min-w-[560px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Utilisateur</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Créé le</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-4">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden /> {u.username}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{u.name || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={u.role === 'super_admin' ? 'bg-stone-900 text-amber-200 border-stone-700' : 'bg-stone-100 text-stone-800 border-stone-300'}>
                        {roleLabel(u.role)}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(u)} title="Modifier">
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Modifier {u.username}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(u)}
                          title="Supprimer"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Supprimer {u.username}</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Création / édition */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) setDialogOpen(false) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Modifier « ${editing.username} »` : 'Nouvel administrateur'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Modifiez le nom, le rôle ou réinitialisez le mot de passe (facultatif).'
                : 'Le compte pourra se connecter avec son identifiant et son mot de passe.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Identifiant de connexion" hint="Lettres minuscules, chiffres, . _ - (3 à 30 caractères).">
              <Input
                value={draft.username}
                onChange={(e) => setDraft((d) => ({ ...d, username: e.target.value }))}
                disabled={editing !== null}
                placeholder="ex : marie.catalogue"
                autoComplete="off"
              />
            </Field>
            <Field label="Nom affiché">
              <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} placeholder="Ex : Marie Dossou" />
            </Field>
            <Field label="Rôle">
              <Select value={draft.role} onValueChange={(v) => setDraft((d) => ({ ...d, role: v }))}>
                <SelectTrigger aria-label="Rôle de l'administrateur">
                  <SelectValue placeholder="Choisir un rôle" />
                </SelectTrigger>
                <SelectContent>
                  {ADMIN_ROLES.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              label={editing ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe'}
              hint={editing ? 'Laissez vide pour conserver le mot de passe actuel.' : '6 caractères minimum.'}
            >
              <Input
                type="password"
                value={draft.password}
                onChange={(e) => setDraft((d) => ({ ...d, password: e.target.value }))}
                autoComplete="new-password"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suppression */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cet administrateur ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteTarget?.username} » ({roleLabel(deleteTarget?.role || '')}) ne pourra plus se connecter à l&apos;espace
              d&apos;administration.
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
