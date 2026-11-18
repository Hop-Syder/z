'use client'

import { useState, type FormEvent } from 'react'
import { Gem, Loader2, Lock, ShieldCheck, User } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Écran de connexion de l'espace administrateur Alixco Luxe. */
export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (!username.trim() || !password) {
      toast.error('Veuillez saisir votre identifiant et votre mot de passe.')
      return
    }
    setBusy(true)
    api
      .post('/api/admin/login', { username: username.trim(), password })
      .then(() => {
        toast.success('Connexion réussie. Bienvenue !')
        onSuccess()
      })
      .catch((err: unknown) => {
        // 429 et identifiants invalides : le serveur renvoie un message clair
        toast.error(err instanceof Error ? err.message : 'Connexion impossible. Veuillez réessayer.')
      })
      .finally(() => setBusy(false))
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-noir px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-stone-800 bg-card p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-noir text-gold ring-1 ring-gold/40">
              <Gem className="h-7 w-7" aria-hidden />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Espace administrateur</h1>
              <p className="mt-1 text-sm text-muted-foreground">Alixco Luxe — Gestion de l&apos;atelier</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-username">Identifiant</Label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="admin-username"
                  className="pl-9"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="admin"
                  disabled={busy}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Mot de passe</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="admin-password"
                  type="password"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="********"
                  disabled={busy}
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Connexion…
                </>
              ) : (
                'Se connecter'
              )}
            </Button>
          </form>

          <div className="mt-6 rounded-lg border border-dashed border-stone-300 bg-secondary p-3">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span>
                Identifiants de démonstration :{' '}
                <span className="font-semibold text-foreground">admin</span> /{' '}
                <span className="font-semibold text-foreground">alixco-admin</span> (modifiables dans
                Réglages → Sécurité).
              </span>
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-ivory/50">Alixco Luxe — Créations artisanales, FCFA</p>
      </div>
    </div>
  )
}
