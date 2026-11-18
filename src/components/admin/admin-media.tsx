'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, ImagePlus, Images, Loader2, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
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
import { EmptyState, Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== MEDIATHEQUE ============================== */

type MediaItem = {
  id: string
  url: string
  filename: string
  alt: string
  size: number
  type: string
  createdAt: string
}

function sizeLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${bytes} o`
}

export function AdminMedia({ onUnauthorized }: AdminSectionProps) {
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const [editTarget, setEditTarget] = useState<MediaItem | null>(null)
  const [editDraft, setEditDraft] = useState({ filename: '', alt: '' })
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null)
  const [usedIn, setUsedIn] = useState<string[]>([])
  const [forceConfirm, setForceConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchMedia = useCallback(() => {
    api
      .get<{ media: MediaItem[] }>('/api/admin/media')
      .then((d) => {
        setMedia(d.media)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger la médiathèque.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchMedia()
  }, [fetchMedia])

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files)
    if (list.length === 0) return
    setUploading(true)
    let failures = 0
    for (const file of list) {
      try {
        const fd = new FormData()
        fd.append('file', file)
        await api.post<{ media: MediaItem }>('/api/admin/media', fd)
      } catch {
        failures += 1
      }
    }
    setUploading(false)
    if (failures === 0) {
      toast.success(list.length > 1 ? `${list.length} fichiers importés.` : 'Fichier importé.')
    } else if (failures === list.length) {
      toast.error("Échec de l'import. Vérifiez le format (JPG, PNG, WebP, GIF) et la taille (5 Mo maximum).")
    } else {
      toast.warning(`${list.length - failures} importé(s), ${failures} échec(s).`)
    }
    fetchMedia()
  }

  function copyUrl(url: string) {
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success('URL copiée dans le presse-papiers.'))
      .catch(() => toast.error('Copie impossible dans ce navigateur.'))
  }

  function openEdit(m: MediaItem) {
    setEditTarget(m)
    setEditDraft({ filename: m.filename, alt: m.alt })
  }

  function handleSaveEdit() {
    if (!editTarget) return
    setSaving(true)
    api
      .put<{ media: MediaItem }>(`/api/admin/media/${editTarget.id}`, { filename: editDraft.filename, alt: editDraft.alt })
      .then(() => {
        toast.success('Média mis à jour.')
        setEditTarget(null)
        fetchMedia()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function requestDelete(m: MediaItem) {
    setDeleteTarget(m)
    setUsedIn([])
    setForceConfirm(false)
  }

  function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    fetch(`/api/admin/media/${deleteTarget.id}${forceConfirm ? '?force=1' : ''}`, { method: 'DELETE', cache: 'no-store' })
      .then(async (res) => {
        if (res.ok) {
          toast.success(forceConfirm ? 'Média supprimé malgré les utilisations.' : 'Média supprimé.')
          setDeleteTarget(null)
          setUsedIn([])
          setForceConfirm(false)
          fetchMedia()
          return
        }
        if (res.status === 409) {
          // Le média est utilisé : la même boîte propose la suppression forcée.
          const data = (await res.json().catch(() => null)) as { usedIn?: string[] } | null
          setUsedIn(Array.isArray(data?.usedIn) ? data?.usedIn || [] : [])
          setForceConfirm(true)
          return
        }
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        toast.error(data?.error || 'Suppression impossible.')
      })
      .catch(() => toast.error('Suppression impossible. Veuillez réessayer.'))
      .finally(() => setDeleting(false))
  }

  if (loading) {
    return <LoadingState label="Chargement de la médiathèque…" />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          Médiathèque <span className="text-base font-normal text-muted-foreground">({media.length} fichier(s))</span>
        </h2>
        <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
          {uploading ? 'Import en cours…' : 'Importer des images'}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="sr-only"
          aria-label="Importer des images"
          onChange={(e) => {
            if (e.target.files) void uploadFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {/* Zone de dépôt */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Zone de dépôt : glissez des images ici pour les importer"
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files) void uploadFiles(e.dataTransfer.files)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragOver ? 'border-primary bg-accent/60' : 'border-border bg-card text-muted-foreground hover:bg-accent/40'
        }`}
      >
        <Images className="h-6 w-6 text-primary" aria-hidden />
        <p className="text-sm font-medium">Glissez vos images ici ou cliquez pour parcourir</p>
        <p className="text-xs">JPG, PNG, WebP ou GIF — 5 Mo maximum par fichier</p>
      </div>

      {media.length === 0 ? (
        <EmptyState
          title="Aucune image dans la médiathèque"
          description="Importez ici les photos utilisées pour les produits, catégories et la page d'accueil."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {media.map((m) => (
            <li key={m.id} className="group overflow-hidden rounded-lg border bg-card">
              <button
                type="button"
                onClick={() => setPreview(m)}
                className="block w-full cursor-zoom-in"
                aria-label={`Aperçu de ${m.filename}`}
              >
                <span className="block aspect-square w-full overflow-hidden bg-secondary">
                  <img src={m.url} alt={m.alt || m.filename} className="h-full w-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
                </span>
              </button>
              <div className="space-y-1.5 p-3">
                <p className="truncate text-sm font-medium" title={m.filename}>{m.filename}</p>
                <p className="text-xs text-muted-foreground">
                  {sizeLabel(m.size)} · {formatDate(m.createdAt)}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Button variant="outline" size="sm" onClick={() => copyUrl(m.url)} title="Copier l'URL">
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                    <span className="sr-only">Copier l&apos;URL</span>
                    <span aria-hidden className="sm:hidden">URL</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEdit(m)} title="Modifier">
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    <span className="sr-only">Modifier</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => requestDelete(m)} title="Supprimer" className="text-destructive hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    <span className="sr-only">Supprimer</span>
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Aperçu grand format */}
      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null) }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.filename}</DialogTitle>
            <DialogDescription>{preview?.url}</DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="space-y-3">
              <img src={preview.url} alt={preview.alt || preview.filename} className="max-h-[60vh] w-full rounded-lg border object-contain bg-secondary" />
              {preview.alt ? <p className="text-sm text-muted-foreground">Texte alternatif : {preview.alt}</p> : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Édition */}
      <Dialog open={editTarget !== null} onOpenChange={(open) => { if (!open) setEditTarget(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier le média</DialogTitle>
            <DialogDescription>Nom affiché et texte alternatif (accessibilité).</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Nom du fichier">
              <Input value={editDraft.filename} onChange={(e) => setEditDraft((d) => ({ ...d, filename: e.target.value }))} />
            </Field>
            <Field label="Texte alternatif (alt)" hint="Décrit l'image pour les lecteurs d'écran et le référencement.">
              <Textarea rows={2} value={editDraft.alt} onChange={(e) => setEditDraft((d) => ({ ...d, alt: e.target.value }))} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>Annuler</Button>
            <Button onClick={handleSaveEdit} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suppression */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) { setDeleteTarget(null); setUsedIn([]); setForceConfirm(false) } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce média ?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                {usedIn.length === 0 ? (
                  <p>« {deleteTarget?.filename} » sera définitivement supprimé de la médiathèque.</p>
                ) : (
                  <>
                    <p className="font-medium text-destructive">
                      Ce média est utilisé dans {usedIn.length} élément(s) :
                    </p>
                    <ul className="max-h-40 overflow-y-auto rounded-md border bg-secondary p-2 text-sm custom-scrollbar">
                      {usedIn.map((u) => (
                        <li key={u} className="list-disc pl-4">{u}</li>
                      ))}
                    </ul>
                    <p>La suppression forcée ne retire pas les références : les images concernées casseront.</p>
                  </>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              disabled={deleting}
            >
              {forceConfirm ? 'Supprimer quand même' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
