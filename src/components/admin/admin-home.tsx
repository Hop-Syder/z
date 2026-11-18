'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, RefreshCw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ============================== PAGE D'ACCUEIL ============================== */

type HomeState = {
  hero: Record<string, string>
  show: Record<string, boolean>
}

type HomeResponse = { home: HomeState }

const HERO_FIELDS: { key: string; label: string; hint?: string; textarea?: boolean; placeholder?: string }[] = [
  { key: 'home.hero.badge', label: 'Badge', placeholder: 'Ex : Atelier artisanal à Cotonou' },
  { key: 'home.hero.title', label: 'Titre', placeholder: 'Ex : Des créations uniques, façonnées à la main' },
  { key: 'home.hero.subtitle', label: 'Sous-titre', placeholder: 'Ex : Bijoux et objets personnalisés' },
  { key: 'home.hero.description', label: 'Description', textarea: true, placeholder: 'Courte présentation affichée sous le titre…' },
  { key: 'home.hero.cta1Label', label: 'Bouton principal — libellé', placeholder: 'Ex : Découvrir la boutique' },
  { key: 'home.hero.cta1Href', label: 'Bouton principal — lien', placeholder: 'Ex : #/boutique' },
  { key: 'home.hero.cta2Label', label: 'Bouton secondaire — libellé', placeholder: 'Ex : Créons ensemble' },
  { key: 'home.hero.cta2Href', label: 'Bouton secondaire — lien', placeholder: 'Ex : #/sur-mesure' },
  { key: 'home.hero.artisanTitle', label: 'Encart artisan — titre', placeholder: 'Ex : Le savoir-faire de nos artisans' },
  { key: 'home.hero.artisanText', label: 'Encart artisan — texte', textarea: true, placeholder: 'Histoire et savoir-faire de l\u2019atelier…' },
  { key: 'home.hero.deliveryTitle', label: 'Bannière livraison — titre', placeholder: 'Ex : Livraison rapide et suivie' },
  { key: 'home.hero.deliveryText', label: 'Bannière livraison — texte', textarea: true, placeholder: 'Engagements de livraison…' },
]

const SHOW_FIELDS: { key: string; label: string }[] = [
  { key: 'home.show.categories', label: 'Catégories' },
  { key: 'home.show.featured', label: 'Produits vedettes' },
  { key: 'home.show.bestsellers', label: 'Meilleures ventes' },
  { key: 'home.show.new', label: 'Nouveautés' },
  { key: 'home.show.custom', label: 'Appel sur mesure' },
  { key: 'home.show.testimonials', label: 'Témoignages' },
  { key: 'home.show.artisan', label: 'Artisan' },
  { key: 'home.show.gallery', label: 'Galerie' },
  { key: 'home.show.delivery', label: 'Bannière livraison' },
  { key: 'home.show.newsletter', label: 'Newsletter' },
]

function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-4 sm:p-5">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

function HomeImageField({
  value,
  onChange,
  label,
  hint,
}: {
  value: string
  onChange: (url: string) => void
  label: string
  hint?: string
}) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  function upload(file: File) {
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    api
      .post<{ media: { url: string } }>('/api/admin/media', fd)
      .then((res) => {
        onChange(res.media.url)
        toast.success('Image importée et associée.')
      })
      .catch((err: unknown) => reportAdminError(err, undefined, "Échec de l'import. Vérifiez le format et la taille (5 Mo maximum)."))
      .finally(() => setUploading(false))
  }

  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-secondary">
          {value ? (
            <img src={value} alt={`Image actuelle : ${label}`} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />
          )}
        </span>
        <div className="min-w-[200px] flex-1 space-y-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://… ou /uploads/…"
            aria-label={`${label} — lien de l'image`}
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <ImagePlus className="h-3.5 w-3.5" aria-hidden />}
              {uploading ? 'Import…' : value ? 'Remplacer' : 'Importer'}
            </Button>
            {value ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')}>
                Retirer
              </Button>
            ) : null}
          </div>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        aria-label={`Importer une image pour ${label}`}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

export function AdminHome({ onUnauthorized }: AdminSectionProps) {
  const [home, setHome] = useState<HomeState | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetchHome = useCallback(() => {
    api
      .get<HomeResponse>('/api/admin/home')
      .then((d) => {
        setHome(d.home)
        setLoading(false)
      })
      .catch((err: unknown) => {
        setLoading(false)
        reportAdminError(err, onUnauthorized, "Impossible de charger le contenu de la page d'accueil.")
      })
  }, [onUnauthorized])

  useEffect(() => {
    fetchHome()
  }, [fetchHome])

  function setHero(key: string, value: string) {
    setHome((h) => (h ? { ...h, hero: { ...h.hero, [key]: value } } : h))
  }

  function setShow(key: string, value: boolean) {
    setHome((h) => (h ? { ...h, show: { ...h.show, [key]: value } } : h))
  }

  function handleSave() {
    if (!home) return
    setSaving(true)
    api
      .put<{ ok: boolean }>('/api/admin/home', { hero: home.hero, show: home.show })
      .then(() => toast.success("Page d'accueil mise à jour — visible immédiatement sur la boutique"))
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  if (loading) {
    return <LoadingState label="Chargement du contenu de la page d'accueil…" />
  }
  if (!home) {
    return (
      <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
        Contenu indisponible pour le moment.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Bannière principale (Hero)" description="Le premier écran vu par vos visiteurs sur la boutique.">
        <div className="grid gap-4 sm:grid-cols-2">
          {HERO_FIELDS.filter((f) => !f.textarea).map((f) => (
            <Field key={f.key} label={f.label} hint={f.hint}>
              <Input
                value={home.hero[f.key] || ''}
                onChange={(e) => setHero(f.key, e.target.value)}
                placeholder={f.placeholder}
              />
            </Field>
          ))}
        </div>
        {HERO_FIELDS.filter((f) => f.textarea).map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint}>
            <Textarea rows={3} value={home.hero[f.key] || ''} onChange={(e) => setHero(f.key, e.target.value)} placeholder={f.placeholder} />
          </Field>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <HomeImageField
            label="Image de fond (ordinateur)"
            hint="Paysage ou horizontal recommandé."
            value={home.hero['home.hero.image'] || ''}
            onChange={(v) => setHero('home.hero.image', v)}
          />
          <HomeImageField
            label="Image de fond (mobile)"
            hint="Format vertical, affichée sur téléphone."
            value={home.hero['home.hero.imageMobile'] || ''}
            onChange={(v) => setHero('home.hero.imageMobile', v)}
          />
        </div>
      </SectionCard>

      <SectionCard title="Encart artisan" description="Présentation du savoir-faire affichée au milieu de la page (section « Artisan »).">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Titre">
            <Input value={home.hero['home.hero.artisanTitle'] || ''} onChange={(e) => setHero('home.hero.artisanTitle', e.target.value)} />
          </Field>
        </div>
        <Field label="Texte">
          <Textarea rows={4} value={home.hero['home.hero.artisanText'] || ''} onChange={(e) => setHero('home.hero.artisanText', e.target.value)} />
        </Field>
      </SectionCard>

      <SectionCard title="Bannière livraison" description="Bandeau de réassurance sur les délais et le suivi de livraison.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Titre">
            <Input value={home.hero['home.hero.deliveryTitle'] || ''} onChange={(e) => setHero('home.hero.deliveryTitle', e.target.value)} />
          </Field>
        </div>
        <Field label="Texte">
          <Textarea rows={3} value={home.hero['home.hero.deliveryText'] || ''} onChange={(e) => setHero('home.hero.deliveryText', e.target.value)} />
        </Field>
        <HomeImageField
          label="Image de la bannière livraison"
          value={home.hero['home.hero.deliveryImage'] || ''}
          onChange={(v) => setHero('home.hero.deliveryImage', v)}
        />
      </SectionCard>

      <SectionCard title="Sections affichées" description="Choisissez les blocs visibles par les visiteurs sur la page d'accueil.">
        <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {SHOW_FIELDS.map((f) => (
            <li key={f.key} className="flex items-center justify-between gap-3 rounded-md border bg-secondary/40 px-3 py-2.5">
              <Label htmlFor={`show-${f.key}`} className="text-sm font-medium">
                {f.label}
              </Label>
              <Switch
                id={`show-${f.key}`}
                checked={home.show[f.key] !== false}
                onCheckedChange={(v) => setShow(f.key, v)}
                aria-label={`Afficher la section ${f.label}`}
              />
            </li>
          ))}
        </ul>
      </SectionCard>

      <div className="sticky bottom-4 flex justify-end gap-2">
        <Button variant="outline" onClick={fetchHome} disabled={saving}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Recharger
        </Button>
        <Button onClick={handleSave} disabled={saving} className="shadow-lg">
          {saving ? 'Enregistrement…' : (
            <>
              <Save className="h-4 w-4" aria-hidden /> Enregistrer la page d&apos;accueil
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
