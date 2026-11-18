'use client'

import { useCallback, useEffect, useState } from 'react'
import { Eye, FileText, Pencil, Plus, Trash2, UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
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

/* ============================== PAGES ============================== */

type PageRow = {
  id: string
  slug: string
  title: string
  content: string
  metaDescription: string
  published: boolean
  createdAt: string
  updatedAt: string
}

type PageDraft = {
  title: string
  slug: string
  metaDescription: string
  content: string
  published: boolean
}

const EMPTY_DRAFT: PageDraft = { title: '', slug: '', metaDescription: '', content: '', published: true }

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function AdminPages({ onUnauthorized }: AdminSectionProps) {
  const [pages, setPages] = useState<PageRow[]>([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<PageRow | null>(null)
  const [draft, setDraft] = useState<PageDraft>(EMPTY_DRAFT)
  const [slugEdited, setSlugEdited] = useState(false)
  const [saving, setSaving] = useState(false)
  const [previewPage, setPreviewPage] = useState<PageDraft | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PageRow | null>(null)

  const fetchPages = useCallback(() => {
    api
      .get<{ pages: PageRow[] }>('/api/admin/pages')
      .then((d) => {
        setPages(d.pages)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les pages.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchPages()
  }, [fetchPages])

  function openCreate() {
    setEditing(null)
    setDraft(EMPTY_DRAFT)
    setSlugEdited(false)
    setDialogOpen(true)
  }

  function openEdit(p: PageRow) {
    setEditing(p)
    setDraft({ title: p.title, slug: p.slug, metaDescription: p.metaDescription, content: p.content, published: p.published })
    setSlugEdited(true)
    setDialogOpen(true)
  }

  function handleTitleChange(value: string) {
    setDraft((d) => ({
      ...d,
      title: value,
      slug: slugEdited ? d.slug : slugify(value),
    }))
  }

  function handleSave() {
    if (!draft.title.trim()) {
      toast.error('Le titre est requis.')
      return
    }
    if (!draft.slug.trim()) {
      toast.error('Le slug est requis.')
      return
    }
    setSaving(true)
    const payload = {
      title: draft.title.trim(),
      slug: draft.slug.trim(),
      metaDescription: draft.metaDescription,
      content: draft.content,
      published: draft.published,
    }
    const request = editing
      ? api.put(`/api/admin/pages/${editing.id}`, payload)
      : api.post('/api/admin/pages', payload)
    request
      .then(() => {
        toast.success(editing ? 'Page mise à jour.' : 'Page créée.')
        setDialogOpen(false)
        fetchPages()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function handleImport() {
    setImporting(true)
    api
      .post<{ created: number; total: number }>('/api/admin/pages/import')
      .then((res) => {
        toast.success(
          res.created > 0
            ? `${res.created} page(s) par défaut importée(s) sur ${res.total}.`
            : 'Toutes les pages par défaut existent déjà — vos modifications sont conservées.'
        )
        fetchPages()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Import impossible.'))
      .finally(() => setImporting(false))
  }

  function handleDelete() {
    if (!deleteTarget) return
    api
      .del(`/api/admin/pages/${deleteTarget.id}`)
      .then(() => {
        toast.success('Page supprimée.')
        setDeleteTarget(null)
        fetchPages()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  if (loading) {
    return <LoadingState label="Chargement des pages…" />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Pages <span className="text-base font-normal text-muted-foreground">({pages.length})</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleImport} disabled={importing}>
            <UploadCloud className="h-4 w-4" aria-hidden /> {importing ? 'Import…' : 'Importer les pages par défaut'}
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden /> Nouvelle page
          </Button>
        </div>
      </div>

      <p className="rounded-lg border border-dashed bg-card px-4 py-3 text-sm text-muted-foreground">
        Ces pages alimentent le site public (pied de page, informations légales). Chaque page est accessible à l&apos;adresse
        <code className="mx-1 rounded bg-secondary px-1.5 py-0.5 text-xs">/api/pages/&lt;slug&gt;</code> une fois publiée.
      </p>

      {pages.length === 0 ? (
        <EmptyState
          title="Aucune page"
          description="Créez une page ou importez les pages par défaut (À propos, CGV, Mentions légales, FAQ…)."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="overflow-x-auto custom-scrollbar">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Titre</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Modifiée le</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pages.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-4">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <FileText className="h-4 w-4 text-muted-foreground" aria-hidden /> {p.title}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.slug}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={p.published ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-stone-100 text-stone-700 border-stone-300'}>
                        {p.published ? 'Publiée' : 'Brouillon'}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(p.updatedAt)}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openEdit(p)} title="Modifier">
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Modifier {p.title}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewPage({ title: p.title, slug: p.slug, metaDescription: p.metaDescription, content: p.content, published: p.published })}
                          title="Aperçu"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Aperçu {p.title}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(p)}
                          title="Supprimer"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">Supprimer {p.title}</span>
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

      {/* Éditeur */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) setDialogOpen(false) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto custom-scrollbar sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier la page' : 'Nouvelle page'}</DialogTitle>
            <DialogDescription>Le contenu conserve les sauts de ligne tels qu&apos;ils sont saisis.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Titre">
              <Input value={draft.title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="Ex : Livraison et retours" />
            </Field>
            <Field label="Slug" hint="Identifiant dans l'URL (lettres minuscules, chiffres, tirets).">
              <Input
                value={draft.slug}
                onChange={(e) => {
                  setSlugEdited(true)
                  setDraft((d) => ({ ...d, slug: e.target.value }))
                }}
                placeholder="livraison-retours"
              />
            </Field>
            <Field label="Description (méta)" hint="Résumé court affiché par les moteurs de recherche.">
              <Input value={draft.metaDescription} onChange={(e) => setDraft((d) => ({ ...d, metaDescription: e.target.value }))} placeholder="Résumé en une phrase…" />
            </Field>
            <Field label="Contenu" hint="Paragraphes simples : les sauts de ligne sont conservés à l'affichage.">
              <Textarea rows={12} value={draft.content} onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))} placeholder="Rédigez le contenu de la page…" className="min-h-[240px]" />
            </Field>
            <div className="flex items-center gap-2">
              <Switch
                checked={draft.published}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, published: v }))}
                aria-label="Page publiée"
                id="page-published"
              />
              <Label htmlFor="page-published" className="text-sm">Page publiée (visible sur le site)</Label>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPreviewPage(draft)}>
              <Eye className="h-4 w-4" aria-hidden /> Aperçu
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Aperçu */}
      <Dialog open={previewPage !== null} onOpenChange={(open) => { if (!open) setPreviewPage(null) }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto custom-scrollbar sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewPage?.title || 'Aperçu'}</DialogTitle>
            <DialogDescription>Aperçu du rendu public — les sauts de ligne sont conservés.</DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-wrap rounded-lg border bg-card p-4 text-sm leading-relaxed">
            {previewPage?.content || 'Page vide.'}
          </div>
        </DialogContent>
      </Dialog>

      {/* Suppression */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette page ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteTarget?.title} » ({deleteTarget?.slug}) sera définitivement supprimée et ne sera plus accessible sur le site.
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
