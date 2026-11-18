'use client'

import type { ReactNode } from 'react'
import { Loader2, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/api'

/** Props communes des sections d'administration (gestion 401 centralisée). */
export type AdminSectionProps = {
  onUnauthorized?: () => void
}

/** Affiche une erreur API : 401 déclenche le retour à l'écran de connexion, sinon toast. */
export function reportAdminError(err: unknown, onUnauthorized?: () => void, fallback?: string) {
  if (err instanceof ApiError && err.status === 401) {
    onUnauthorized?.()
    return
  }
  toast.error(err instanceof Error ? err.message : fallback || 'Une erreur est survenue. Veuillez réessayer.')
}

/** Étoiles de notation en lecture seule. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className || ''}`} aria-label={`Note : ${rating} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={`h-3.5 w-3.5 ${i <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`}
        />
      ))}
    </span>
  )
}

/** Champ de formulaire avec libellé et texte d'aide optionnel. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

/** Chargement centré (spinner + libellé). */
export function LoadingState({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
      <p className="text-sm text-muted-foreground">{label || 'Chargement…'}</p>
    </div>
  )
}

/** Message d'état vide élégant. */
export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
      <p className="font-medium text-foreground">{title}</p>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  )
}

/** Encart d'information (fond carte, bord pointillé). */
export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground">
      {children}
    </div>
  )
}
