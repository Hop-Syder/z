'use client'

import { useCallback, useEffect, useState } from 'react'
import { Info, Save, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== PAIEMENTS ============================== */

type ProviderConfig = {
  enabled: boolean
  label: string
  instructions: string
  environment: 'demo'
  updatedAt: string
}

type ProvidersState = Record<string, ProviderConfig>

const PROVIDER_ORDER: { id: string; hint: string }[] = [
  { id: 'mobile_money', hint: 'MTN MoMo / Moov Money — le plus utilisé au Bénin.' },
  { id: 'bank_transfer', hint: 'Coordonnées bancaires communiquées après commande.' },
  { id: 'card', hint: 'Passerelle carte bancaire — bientôt disponible.' },
  { id: 'cod', hint: 'Paiement en espèces à la réception du colis.' },
]

export function AdminPayments({ onUnauthorized }: AdminSectionProps) {
  const [providers, setProviders] = useState<ProvidersState | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetchProviders = useCallback(() => {
    api
      .get<{ providers: ProvidersState }>('/api/admin/payments')
      .then((d) => {
        setProviders(d.providers)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, 'Impossible de charger les moyens de paiement.')
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  function update(id: string, patch: Partial<ProviderConfig>) {
    setProviders((p) => (p ? { ...p, [id]: { ...p[id], ...patch } } : p))
  }

  function handleSave() {
    if (!providers) return
    setSaving(true)
    api
      .put<{ ok: boolean }>('/api/admin/payments', {
        providers: Object.fromEntries(
          Object.entries(providers).map(([id, cfg]) => [
            id,
            { enabled: cfg.enabled, label: cfg.label, instructions: cfg.instructions },
          ])
        ),
      })
      .then(() => toast.success('Moyens de paiement enregistrés.'))
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  if (loading) {
    return <LoadingState label="Chargement des moyens de paiement…" />
  }
  if (!providers) {
    return <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">Configuration indisponible.</p>
  }

  return (
    <div className="space-y-4">
      <Alert>
        <Info className="h-4 w-4" aria-hidden />
        <AlertTitle>Mode démonstration</AlertTitle>
        <AlertDescription>
          Les passerelles de paiement réelles ne sont pas encore connectées. Aucun paiement n&apos;est encaissé
          automatiquement — mode démonstration honnête affiché aux clients.
        </AlertDescription>
      </Alert>

      {PROVIDER_ORDER.map(({ id, hint }) => {
        const cfg = providers[id]
        if (!cfg) return null
        return (
          <section key={id} className="rounded-lg border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Wallet className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">{cfg.label}</h2>
                  <p className="text-sm text-muted-foreground">{hint}</p>
                </div>
              </div>
              <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">
                Environnement : démonstration
              </Badge>
            </div>

            <div className="mt-4 space-y-4">
              <label className="flex items-center gap-2 text-sm" htmlFor={`pay-${id}`}>
                <Switch
                  id={`pay-${id}`}
                  checked={cfg.enabled}
                  onCheckedChange={(v) => update(id, { enabled: v })}
                  aria-label={`${cfg.label} activé`}
                />
                Proposer ce moyen de paiement aux clients
              </label>
              <Field label="Instructions affichées au client" hint="Visibles à l'étape paiement du tunnel de commande.">
                <Textarea rows={3} value={cfg.instructions} onChange={(e) => update(id, { instructions: e.target.value })} />
              </Field>
            </div>
          </section>
        )
      })}

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="shadow-lg">
          {saving ? 'Enregistrement…' : (
            <>
              <Save className="h-4 w-4" aria-hidden /> Enregistrer les moyens de paiement
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
