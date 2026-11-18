'use client'

/* Vue « Sur mesure » — demande de création personnalisée à l'atelier Alixco Luxe. */

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'
import { Link } from '@/lib/router'
import { CUSTOM_REQUEST_TYPES } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  PenLine,
  MessageCircle,
  Hammer,
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  X,
  ImagePlus,
  ShoppingBag,
  PackageSearch,
  Mail,
  Send,
} from 'lucide-react'
import type { AccountDTO } from '@/lib/types'

type FormState = {
  name: string
  phone: string
  email: string
  type: string
  description: string
  budget: string
  dimensions: string
  desiredDate: string
}

type SubmitResponse = { ok: boolean; id: string; message: string }

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const EMPTY_FORM: FormState = {
  name: '',
  phone: '',
  email: '',
  type: '',
  description: '',
  budget: '',
  dimensions: '',
  desiredDate: '',
}

const BUDGETS = [
  'Moins de 10 000 FCFA',
  '10 000 à 25 000 FCFA',
  '25 000 à 50 000 FCFA',
  'Plus de 50 000 FCFA',
  'À définir ensemble',
]

const MAX_PHOTOS = 6

const STEPS: { icon: typeof PenLine; title: string; text: string }[] = [
  {
    icon: PenLine,
    title: 'Décrivez votre projet',
    text: 'Idée, budget, dimensions, photos d\'inspiration : plus vous êtes précis, plus le devis sera juste.',
  },
  {
    icon: MessageCircle,
    title: 'Réponse de l\'atelier sous 48 h ouvrées',
    text: 'Vous recevez une proposition créative détaillée, accompagnée d\'un devis et d\'un délai de réalisation.',
  },
  {
    icon: Hammer,
    title: 'Vous validez, nous créons',
    text: 'Après votre accord, votre création est réalisée à la main dans notre atelier, puis expédiée.',
  },
]

function validateForm(f: FormState): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!f.name.trim()) errors.name = 'Votre nom est requis.'
  if (!f.phone.trim()) errors.phone = 'Votre téléphone est requis.'
  if (!EMAIL_RE.test(f.email.trim())) errors.email = 'Saisissez une adresse e-mail valide.'
  if (!f.type) errors.type = 'Choisissez un type de création.'
  if (f.description.trim().length < 20) errors.description = 'Décrivez votre projet en 20 caractères minimum.'
  return errors
}

export function CustomRequestView() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [attempted, setAttempted] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [inlineError, setInlineError] = useState('')

  const [inspoLinks, setInspoLinks] = useState<string[]>([])
  const [linkInput, setLinkInput] = useState('')
  const [files, setFiles] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  const [success, setSuccess] = useState<{ id: string; message: string } | null>(null)

  /* Préremplissage depuis le compte client, sans écraser ce que le visiteur a déjà saisi. */
  useEffect(() => {
    api
      .get<{ account: AccountDTO | null }>('/api/auth/me')
      .then((res) => {
        const acc = res.account
        if (!acc) return
        setForm((f) => ({
          ...f,
          name: f.name || acc.name || '',
          phone: f.phone || acc.phone || '',
          email: f.email || acc.email || '',
        }))
      })
      .catch(() => {
        /* visiteur non connecté : formulaire vide */
      })
  }, [])

  const update = (patch: Partial<FormState>) => {
    const next = { ...form, ...patch }
    setForm(next)
    if (attempted) setFieldErrors(validateForm(next))
  }

  const addLink = () => {
    const url = linkInput.trim()
    if (!/^https?:\/\/.+/i.test(url)) {
      toast.error('Veuillez saisir une URL valide, commençant par http(s)://.')
      return
    }
    if (inspoLinks.includes(url)) {
      toast.warning('Ce lien a déjà été ajouté.')
      return
    }
    setInspoLinks((l) => [...l, url])
    setLinkInput('')
  }

  const onFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    if (!picked.length) return
    const room = MAX_PHOTOS - files.length
    if (room <= 0) {
      toast.error(`Limite de ${MAX_PHOTOS} photos atteinte.`)
      return
    }
    const selected = picked.slice(0, room)
    if (picked.length > room) {
      toast.warning(`Limite de ${MAX_PHOTOS} photos : ${picked.length - room} fichier(s) ignoré(s).`)
    }
    setUploading(true)
    Promise.all(
      selected.map((file) => {
        const fd = new FormData()
        fd.append('file', file)
        return api
          .post<{ url: string }>('/api/upload', fd)
          .then((res) => res.url)
          .catch((err) => {
            toast.error(err instanceof ApiError ? err.message : `Import impossible : ${file.name}`)
            return null
          })
      })
    )
      .then((urls) => {
        const ok = urls.filter((u): u is string => !!u)
        if (ok.length) setFiles((f) => [...f, ...ok].slice(0, MAX_PHOTOS))
      })
      .finally(() => setUploading(false))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setAttempted(true)
    const errors = validateForm(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      toast.error('Veuillez corriger les champs indiqués.')
      return
    }
    setSubmitting(true)
    setInlineError('')
    api
      .post<SubmitResponse>('/api/custom-requests', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        type: form.type,
        description: form.description.trim(),
        budget: form.budget,
        dimensions: form.dimensions.trim(),
        desiredDate: form.desiredDate,
        inspiration: inspoLinks.join(', '),
        attachments: files,
      })
      .then((res) => {
        setSuccess({ id: res.id, message: res.message })
        toast.success('Votre demande a été envoyée à l\'atelier.')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : 'Envoi impossible. Veuillez réessayer.'
        setInlineError(msg)
        toast.error(msg)
      })
      .finally(() => setSubmitting(false))
  }

  const copyReference = () => {
    if (!success) return
    try {
      navigator.clipboard
        .writeText(success.id)
        .then(() => toast.success('Référence copiée.'))
        .catch(() => toast.error('Copie impossible sur ce navigateur.'))
    } catch {
      toast.error('Copie impossible sur ce navigateur.')
    }
  }

  const err = (key: string) => fieldErrors[key]
  const hasErr = (key: string) => !!fieldErrors[key]

  return (
    <div>

      {/* Hero */}
      <section className="bg-noir text-ivory">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Atelier Alixco Luxe</p>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">Créons ensemble votre idée</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ivory/75 sm:text-base">
            Tous les projets ne figurent pas au catalogue… décrivez votre idée, nous la réalisons.
          </p>
        </div>
      </section>

      {/* Trois étapes */}
      <section className="mx-auto w-full max-w-4xl px-4 pt-8 sm:px-6" aria-label="Comment ça se passe">
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <Card className="h-full">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-sm font-bold text-muted-foreground">
                      Étape {i + 1}
                    </span>
                  </div>
                  <p className="mt-3 font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* Formulaire ou écran de succès */}
      <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:pb-12">
        {success ? (
          <Card className="border-gold/50">
            <CardContent className="flex flex-col items-center p-6 text-center sm:p-10">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                <CheckCircle2 className="h-9 w-9 text-emerald-600" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold">Demande transmise à l&apos;atelier</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{success.message}</p>

              <div className="mt-6 flex w-full max-w-sm items-center justify-between gap-3 rounded-md border border-dashed border-gold bg-accent/50 px-4 py-3">
                <div className="min-w-0 text-left">
                  <p className="text-xs text-muted-foreground">Référence de votre demande</p>
                  <p className="truncate font-mono text-sm font-bold">{success.id}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-11 shrink-0"
                  onClick={copyReference}
                  aria-label="Copier la référence"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Conservez cette référence : elle permet à l&apos;atelier de retrouver votre demande.
              </p>

              <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                <Button className="h-11" asChild>
                  <Link to="/">
                    <ShoppingBag className="h-4 w-4" />
                    Retour à la boutique
                  </Link>
                </Button>
                <Button variant="outline" className="h-11" asChild>
                  <Link to="/suivi">
                    <PackageSearch className="h-4 w-4" />
                    Suivre
                  </Link>
                </Button>
                <Button variant="ghost" className="h-11" asChild>
                  <Link to="/info/contact">
                    <Mail className="h-4 w-4" />
                    Nous contacter
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold">Décrivez votre projet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Champs marqués d&apos;un * obligatoires — le reste affine votre devis.
              </p>

              <form onSubmit={submit} className="mt-5 space-y-5" aria-label="Demande de création sur mesure">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="cr-name">
                      Nom et prénom <span aria-hidden className="text-red-700">*</span>
                    </Label>
                    <Input
                      id="cr-name"
                      className={`mt-1 ${hasErr('name') ? 'border-red-400' : ''}`}
                      value={form.name}
                      onChange={(e) => update({ name: e.target.value })}
                      autoComplete="name"
                    />
                    {err('name') && (
                      <p className="mt-1 text-xs text-red-700" role="alert">
                        {err('name')}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="cr-phone">
                      Téléphone <span aria-hidden className="text-red-700">*</span>
                    </Label>
                    <Input
                      id="cr-phone"
                      type="tel"
                      className={`mt-1 ${hasErr('phone') ? 'border-red-400' : ''}`}
                      value={form.phone}
                      onChange={(e) => update({ phone: e.target.value })}
                      placeholder="+229 01 02 03 04 05"
                      autoComplete="tel"
                    />
                    {err('phone') && (
                      <p className="mt-1 text-xs text-red-700" role="alert">
                        {err('phone')}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="cr-email">
                    E-mail <span aria-hidden className="text-red-700">*</span>
                  </Label>
                  <Input
                    id="cr-email"
                    type="email"
                    className={`mt-1 ${hasErr('email') ? 'border-red-400' : ''}`}
                    value={form.email}
                    onChange={(e) => update({ email: e.target.value })}
                    placeholder="vous@exemple.com"
                    autoComplete="email"
                  />
                  {err('email') && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {err('email')}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="cr-type">
                    Type de création <span aria-hidden className="text-red-700">*</span>
                  </Label>
                  <Select value={form.type || undefined} onValueChange={(v) => update({ type: v })}>
                    <SelectTrigger id="cr-type" className={`mt-1 ${hasErr('type') ? 'border-red-400' : ''}`}>
                      <SelectValue placeholder="Choisir un type de création" />
                    </SelectTrigger>
                    <SelectContent>
                      {CUSTOM_REQUEST_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {err('type') && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {err('type')}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="cr-description">
                    Description du projet <span aria-hidden className="text-red-700">*</span>
                  </Label>
                  <Textarea
                    id="cr-description"
                    rows={5}
                    className={`mt-1 ${hasErr('description') ? 'border-red-400' : ''}`}
                    value={form.description}
                    onChange={(e) => update({ description: e.target.value })}
                    placeholder="Ex. : un bracelet en cuir gravé aux prénoms de mes deux enfants, couleur camel, fermeture dorée…"
                  />
                  <p
                    className={`mt-1 text-xs ${
                      form.description.trim().length < 20 ? 'text-red-700' : 'text-muted-foreground'
                    }`}
                  >
                    {form.description.trim().length} caractères — minimum 20.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="cr-budget">Budget estimatif (optionnel)</Label>
                    <Select value={form.budget || undefined} onValueChange={(v) => update({ budget: v })}>
                      <SelectTrigger id="cr-budget" className="mt-1">
                        <SelectValue placeholder="Sélectionner une fourchette" />
                      </SelectTrigger>
                      <SelectContent>
                        {BUDGETS.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="cr-dimensions">Dimensions souhaitées (optionnel)</Label>
                    <Input
                      id="cr-dimensions"
                      className="mt-1"
                      value={form.dimensions}
                      onChange={(e) => update({ dimensions: e.target.value })}
                      placeholder="Ex. : 40 × 60 cm, tour de poignet 16 cm…"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="cr-date">Date souhaitée (optionnel)</Label>
                  <Input
                    id="cr-date"
                    type="date"
                    className="mt-1"
                    value={form.desiredDate}
                    onChange={(e) => update({ desiredDate: e.target.value })}
                  />
                </div>

                {/* Photos d'inspiration : liens + import de fichiers */}
                <fieldset className="rounded-md border border-dashed p-4">
                  <legend className="px-1 text-sm font-semibold">Photos d&apos;inspiration (optionnel)</legend>
                  <p className="text-xs text-muted-foreground">
                    Ajoutez des liens ou importez jusqu&apos;à {MAX_PHOTOS} images (JPG, PNG, WebP ou GIF —
                    5 Mo maximum par fichier).
                  </p>

                  <div className="mt-3 flex gap-2">
                    <Input
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addLink()
                        }
                      }}
                      placeholder="URL d'une image d'inspiration"
                      inputMode="url"
                      aria-label="URL d'une image d'inspiration"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 shrink-0"
                      onClick={addLink}
                      aria-label="Ajouter le lien"
                    >
                      <Plus className="h-4 w-4" />
                      Ajouter
                    </Button>
                  </div>

                  {inspoLinks.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-2" aria-label="Liens d'inspiration ajoutés">
                      {inspoLinks.map((url) => (
                        <li
                          key={url}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-secondary px-3 py-1.5 text-xs"
                        >
                          <span className="max-w-[220px] truncate">{url}</span>
                          <button
                            type="button"
                            onClick={() => setInspoLinks((l) => l.filter((u) => u !== url))}
                            aria-label="Retirer ce lien"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-accent"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {files.map((url) => (
                      <div
                        key={url}
                        className="relative h-20 w-20 overflow-hidden rounded-md border bg-secondary"
                      >
                        <Image src={url} alt="Photo d'inspiration importée" fill sizes="80px" className="object-cover" />
                        <button
                          type="button"
                          onClick={() => setFiles((f) => f.filter((u) => u !== url))}
                          aria-label="Retirer cette photo"
                          className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-noir/70 text-ivory"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {files.length < MAX_PHOTOS && (
                      <label
                        htmlFor="cr-photos"
                        className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary ${
                          uploading ? 'pointer-events-none opacity-60' : ''
                        }`}
                      >
                        {uploading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <ImagePlus className="h-5 w-5" />
                        )}
                        <span className="text-[10px] font-medium">Ajouter</span>
                      </label>
                    )}
                    <input
                      id="cr-photos"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      className="sr-only"
                      onChange={onFilesChange}
                      disabled={uploading || files.length >= MAX_PHOTOS}
                    />
                  </div>
                </fieldset>

                {inlineError && (
                  <Alert variant="destructive" role="alert">
                    <AlertTitle>Envoi impossible</AlertTitle>
                    <AlertDescription>{inlineError}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="h-12 w-full" disabled={submitting || uploading}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Envoyer ma demande à l&apos;atelier
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Sans engagement — l&apos;atelier vous répond sous 48 h ouvrées avec une proposition et un devis.
                </p>
              </form>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  )
}
