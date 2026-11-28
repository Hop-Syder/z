'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Clock,
  Layers,
  Loader2,
  Maximize2,
  MessageCircle,
  Minus,
  PackageX,
  PenLine,
  Plus,
  RefreshCw,
  Ruler,
  Share2,
  ShoppingBag,
  Sparkles,
  Truck,
  Upload,
} from 'lucide-react'
import { Link } from '@/lib/router'
import { api, ApiError } from '@/lib/api'
import { AVAILABILITY } from '@/lib/constants'
import {
  computeCustomizationUnitPrice,
  computeVariantUnitPrice,
  validateOptionAnswers,
  validateVariantSelections,
} from '@/lib/pricing'
import { delayLabel, fontFamilyFor, formatDate, formatXOF } from '@/lib/format'
import { useCart } from '@/lib/store'
import { useI18n } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState } from '@/components/shop/empty-state'
import { ProductCard } from '@/components/shop/product-card'
import { SectionTitle } from '@/components/shop/section-title'
import { StarRating } from '@/components/shop/star-rating'
import type { OptionGroup, Product, ReviewDTO, SettingsDTO } from '@/lib/types'

type ProductResponse = { product: Product; reviews: ReviewDTO[]; related: Product[] }

const REQUIRED_BADGE_CLASSES = 'border-primary/50 px-2 py-0 text-[10px] text-primary'

/** Construit la map id -> libellé pour le panier. */
function labelsOf(groups: { id: string; label: string }[]): Record<string, string> {
  return Object.fromEntries(groups.map((g) => [g.id, g.label]))
}

export function ProductView({ slug }: { slug: string }) {
  const { t, lang } = useI18n()
  const cart = useCart()

  /* Données */
  const [data, setData] = useState<ProductResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [settings, setSettings] = useState<SettingsDTO | null>(null)

  /* Galerie et sélection */
  const [imageIndex, setImageIndex] = useState(0)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [color, setColor] = useState('')

  /* Configurateur */
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({})
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState<Record<string, boolean>>({})
  const [missing, setMissing] = useState<Record<string, boolean>>({})
  const [quantity, setQuantity] = useState(1)

  /* Avis */
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewName, setReviewName] = useState('')
  const [reviewRating, setReviewRating] = useState('5')
  const [reviewText, setReviewText] = useState('')
  const [reviewSending, setReviewSending] = useState(false)

  /* Réinitialisation complète à chaque changement de produit
     (ajustement d'état pendant le rendu, sans useEffect). */
  const [lastSlug, setLastSlug] = useState(slug)
  if (lastSlug !== slug) {
    setLastSlug(slug)
    setData(null)
    setFailed(false)
    setNotFound(false)
    setImageIndex(0)
    setColor('')
    setVariantSelections({})
    setAnswers({})
    setMissing({})
    setQuantity(1)
  }

  const loading = !data && !failed && !notFound

  useEffect(() => {
    let cancelled = false
    api
      .get<ProductResponse>(`/api/products/${encodeURIComponent(slug)}`)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setFailed(false)
        setNotFound(false)
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true)
        } else {
          setFailed(true)
          toast.error(err instanceof ApiError ? err.message : t('prod.error.load'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [slug, reloadKey, t])

  useEffect(() => {
    let cancelled = false
    api
      .get<{ settings: SettingsDTO }>('/api/settings')
      .then((d) => {
        if (!cancelled) setSettings(d.settings)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const product = data?.product ?? null
  const reviews = data?.reviews ?? []
  const related = data?.related ?? []
  const images = product?.images ?? []
  const currentImage = images[imageIndex] || images[0] || ''

  /* Prix temps réel */
  const customizationUnit = useMemo(
    () => (product ? computeCustomizationUnitPrice(product.optionsConfig, answers) : 0),
    [product, answers]
  )
  const variantUnit = useMemo(
    () => (product ? computeVariantUnitPrice(product.variants, variantSelections) : 0),
    [product, variantSelections]
  )
  const totalUnit = (product?.basePrice ?? 0) + customizationUnit + variantUnit

  /* Aperçu temps réel */
  const previewGroup = product?.optionsConfig.find(
    (g) => g.showPreview && (g.type === 'text' || g.type === 'textarea')
  )
  const previewValue = previewGroup ? (answers[previewGroup.id] || '').trim() : ''
  const policeGroup = product?.optionsConfig.find(
    (g) =>
      g.type === 'select' &&
      (g.id.toLowerCase().includes('police') || g.label.toLowerCase().includes('police'))
  )
  const previewFontFamily = fontFamilyFor(policeGroup ? answers[policeGroup.id] : undefined)
  const previewColor = previewGroup?.previewDefaults?.color || '#C9A227'

  /* Handlers configurateur */
  const setAnswer = (id: string, value: string) => {
    setAnswers((a) => ({ ...a, [id]: value }))
    setMissing((m) => (m[id] ? { ...m, [id]: false } : m))
  }

  const setVariant = (id: string, value: string) => {
    setVariantSelections((s) => ({ ...s, [id]: value }))
    setMissing((m) => (m[`v_${id}`] ? { ...m, [`v_${id}`]: false } : m))
  }

  const handleUpload = async (g: OptionGroup, file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error(t('prod.upload.badType'))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('prod.upload.tooLarge'))
      return
    }
    setUploading((u) => ({ ...u, [g.id]: true }))
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await api.post<{ url: string }>('/api/upload', fd)
      setAnswer(g.id, res.url)
      toast.success(t('prod.upload.success'))
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('prod.upload.error'))
    } finally {
      setUploading((u) => ({ ...u, [g.id]: false }))
    }
  }

  const handleAddToCart = () => {
    if (!product) return
    const errors = [
      ...validateVariantSelections(product.variants, variantSelections),
      ...validateOptionAnswers(product.optionsConfig, answers),
    ]
    if (errors.length > 0) {
      toast.error(errors[0])
      const nextMissing: Record<string, boolean> = {}
      for (const g of product.variants) {
        if (g.required !== false && !variantSelections[g.id]) nextMissing[`v_${g.id}`] = true
      }
      for (const g of product.optionsConfig) {
        if (g.required && !(answers[g.id] || '').trim()) nextMissing[g.id] = true
      }
      setMissing(nextMissing)
      return
    }
    setMissing({})
    // Libellés lisibles pour l'affichage (panier, commande, suivi)
    const variantDisplay: Record<string, string> = {}
    for (const g of product.variants) {
      const choice = g.choices.find((c) => c.value === variantSelections[g.id])
      if (choice) variantDisplay[g.id] = choice.priceDelta
        ? `${choice.label} (+ ${choice.priceDelta} FCFA)`
        : choice.label
    }
    const optionDisplay: Record<string, string> = {}
    for (const g of product.optionsConfig) {
      const raw = (answers[g.id] || '').trim()
      if (!raw) continue
      const choice = g.choices?.find((c) => c.value === raw)
      if (choice) {
        optionDisplay[g.id] = choice.priceDelta
          ? `${choice.label} (+ ${choice.priceDelta} FCFA)`
          : choice.label
      } else {
        optionDisplay[g.id] = raw
      }
    }
    cart.add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] || '',
      basePrice: product.basePrice,
      availability: product.availability,
      fabricationDays: product.fabricationDays,
      variantSelections,
      optionAnswers: answers,
      variantLabels: labelsOf(product.variants),
      optionLabels: labelsOf(product.optionsConfig),
      variantDisplay,
      optionDisplay,
      customizationUnitPrice: customizationUnit + variantUnit,
      quantity,
      ...(color ? { color } : {}),
    })
    toast.success(t('prod.added'))
    window.location.hash = '/panier'
  }

  const handleShare = () => {
    if (!navigator.clipboard) {
      toast.error(t('prod.share.unavailable'))
      return
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => toast.success(t('prod.share.copied')))
      .catch(() => toast.error(t('prod.share.copyError')))
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!product || reviewSending) return
    setReviewSending(true)
    try {
      const res = await api.post<{ ok: boolean; message: string }>('/api/reviews', {
        productId: product.id,
        name: reviewName.trim(),
        rating: Number(reviewRating) || 5,
        text: reviewText.trim(),
      })
      toast.success(res.message)
      setReviewOpen(false)
      setReviewName('')
      setReviewRating('5')
      setReviewText('')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('prod.review.error'))
    } finally {
      setReviewSending(false)
    }
  }

  const retry = () => setReloadKey((k) => k + 1)
  const avail = product ? AVAILABILITY[product.availability] : undefined

  return (
    <div className="flex flex-col">
      {/* Chargement */}
      {loading && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-12 pb-8 sm:pt-16 sm:pb-12 lg:pt-20">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-3/4" />
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      )}

      {/* Produit introuvable */}
      {notFound && (
        <div className="mx-auto w-full max-w-3xl px-4 py-16">
          <EmptyState
            icon={PackageX}
            title={t('prod.notfound.title')}
            description={t('prod.notfound.text')}
            actionLabel={t('prod.notfound.action')}
            actionTo="/catalogue"
          />
        </div>
      )}

      {/* Erreur réseau */}
      {failed && (
        <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-16 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent">
            <AlertTriangle className="h-7 w-7 text-primary" aria-hidden="true" />
          </span>
          <h1 className="font-display text-lg font-semibold">{t('prod.error.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('home.error.text')}
          </p>
          <Button onClick={retry} className="mt-5 h-11">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('home.error.retry')}
          </Button>
        </div>
      )}

      {product && (
        <>
          <div className="mx-auto w-full max-w-7xl px-4 pt-12 pb-8 sm:pt-16 sm:pb-12 lg:pt-20">
            <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
              {/* A. GALERIE */}
              <div className="flex flex-col gap-3 lg:sticky lg:top-32 lg:self-start">
                <div className="relative aspect-square overflow-hidden rounded-xl border bg-secondary">
                  {currentImage ? (
                    <Image
                      src={currentImage}
                      alt={t('prod.image.mainAlt', { name: product.name })}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      {t('card.comingSoon')}
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-col gap-1">
                    {product.isNew && (
                      <Badge className="border-0 bg-primary text-primary-foreground">{t('card.badge.new')}</Badge>
                    )}
                    {product.bestSeller && (
                      <Badge className="border-0 bg-noir text-amber-200">{t('card.badge.best')}</Badge>
                    )}
                    {product.customizable && (
                      <Badge className="border border-orange-200 bg-white/95 text-orange-700">
                        {t('card.badge.custom')}
                      </Badge>
                    )}
                  </div>
                  {currentImage && (
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      aria-label={t('prod.zoom.aria')}
                      className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-sm transition hover:bg-white"
                    >
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {images.map((src, i) => (
                      <button
                        key={`${src}-${i}`}
                        type="button"
                        onClick={() => setImageIndex(i)}
                        aria-label={t('prod.thumb.aria', { n: i + 1, name: product.name })}
                        aria-current={i === imageIndex ? 'true' : undefined}
                        className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-20 sm:w-20 ${
                          i === imageIndex
                            ? 'border-primary opacity-100'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <Image
                          src={src}
                          alt={t('prod.image.alt', { name: product.name, n: i + 1 })}
                          fill
                          sizes="(max-width: 640px) 64px, 80px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* B/C/D. INFOS + COULEURS + CONFIGURATEUR */}
              <div className="space-y-6">
                <div className="space-y-1">
                  {product.categorySlug && (
                    <Link
                      to={`/categorie/${product.categorySlug}`}
                      className="text-xs font-semibold uppercase tracking-[0.15em] text-primary hover:underline"
                    >
                      {product.categoryName}
                    </Link>
                  )}
                  <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
                    {product.name}
                  </h1>
                  {typeof product.rating === 'number' && (
                    <div className="mt-2 flex items-center gap-2">
                      <StarRating rating={product.rating} showValue />
                      {typeof product.reviewCount === 'number' && (
                        <span className="text-sm text-muted-foreground">
                          {t('prod.reviews.count', {
                            count: product.reviewCount,
                            p: product.reviewCount > 1 ? 's' : '',
                          })}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="mt-3 text-2xl font-bold text-primary sm:text-3xl">
                    {product.customizable && (
                      <span className="mr-2 align-middle text-sm font-medium text-muted-foreground">
                        {t('prod.price.from')}
                      </span>
                    )}
                    {formatXOF(product.basePrice)}
                  </p>
                  {product.shortDescription && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base line-clamp-2">
                      {product.shortDescription}
                    </p>
                  )}
                </div>

                {/* Disponibilité + délai */}
                {avail && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`${avail.badge} px-3 py-1`}>
                      {avail.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{avail.description}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {t('prod.leadtime')}{' '}
                    <strong>{delayLabel(product.fabricationDays, product.fabricationDays, lang)}</strong>
                  </span>
                </div>

                {/* C. COULEURS */}
                {product.colors.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">
                      {t('prod.colors', {
                        s: product.colors.length > 1 ? 's' : '',
                        p: product.colors.length > 1 ? 's' : '',
                      })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {product.colors.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setColor(c.value)}
                          aria-pressed={color === c.value}
                          className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors ${
                            color === c.value
                              ? 'border-primary bg-accent font-medium text-accent-foreground'
                              : 'border-border bg-card hover:border-primary/50'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: c.value }}
                            aria-hidden="true"
                          />
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* D. CONFIGURATEUR */}
                {product.customizable && (
                  <div className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
                    <h2 className="font-display text-lg font-semibold">
                      {t('prod.customize.title')}
                    </h2>

                    {/* Aperçu temps réel */}
                    {previewGroup && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold">{t('prod.preview.title')}</p>
                        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-secondary">
                          {images[0] ? (
                            <Image
                              src={images[0]}
                              alt={t('prod.preview.alt', { name: product.name })}
                              fill
                              sizes="(max-width: 1024px) 100vw, 50vw"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                              {t('card.comingSoon')}
                            </div>
                          )}
                          {previewValue && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-noir/70 to-transparent p-4 pt-10">
                              <p
                                className="text-center leading-snug"
                                style={{
                                  fontFamily: previewFontFamily,
                                  color: previewColor,
                                  textShadow: '0 1px 2px rgba(0,0,0,0.35)',
                                  fontSize: 'clamp(18px, 4vw, 32px)',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {previewValue}
                              </p>
                            </div>
                          )}
                        </div>
                        <p className="rounded-lg bg-secondary px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                          {t('prod.preview.note')}
                        </p>
                      </div>
                    )}

                    {/* Variantes */}
                    {product.variants.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                          {t('prod.variants')}
                        </h3>
                        {product.variants.map((g) => (
                          <div key={g.id} className="space-y-2">
                            <div className="flex items-center gap-2">
                              <Label htmlFor={`var-${g.id}`}>{g.label}</Label>
                              {g.required !== false && (
                                <Badge variant="outline" className={REQUIRED_BADGE_CLASSES}>
                                  {t('prod.required')}
                                </Badge>
                              )}
                            </div>
                            <Select
                              value={variantSelections[g.id] || undefined}
                              onValueChange={(v) => setVariant(g.id, v)}
                            >
                              <SelectTrigger
                                id={`var-${g.id}`}
                                className={`h-11 w-full ${
                                  missing[`v_${g.id}`] ? 'border-destructive' : ''
                                }`}
                              >
                                <SelectValue placeholder={t('prod.choose')} />
                              </SelectTrigger>
                              <SelectContent>
                                {g.choices.map((c) => (
                                  <SelectItem key={c.value} value={c.value}>
                                    <span className="flex items-center gap-2">
                                      {c.label}
                                      {c.priceDelta ? (
                                        <span className="text-xs font-medium text-primary">
                                          + {formatXOF(c.priceDelta)}
                                        </span>
                                      ) : null}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Options de personnalisation */}
                    {product.optionsConfig.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                          {t('prod.options.title')}
                        </h3>
                        {product.optionsConfig.map((g) => {
                          const errorBorder = missing[g.id] ? 'border-destructive' : ''
                          return (
                            <div key={g.id} className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Label htmlFor={`opt-${g.id}`}>{g.label}</Label>
                                {g.required && (
                                  <Badge variant="outline" className={REQUIRED_BADGE_CLASSES}>
                                    {t('prod.required')}
                                  </Badge>
                                )}
                                {g.priceDelta ? (
                                  <span className="text-xs font-medium text-primary">
                                    + {formatXOF(g.priceDelta)}
                                  </span>
                                ) : null}
                                {g.perCharPrice ? (
                                  <span className="text-xs text-muted-foreground">
                                    + {formatXOF(g.perCharPrice)} {t('prod.perChar')}
                                  </span>
                                ) : null}
                              </div>

                              {(g.type === 'text' || g.type === 'textarea' || g.type === 'date' || g.type === 'number') && (
                                <div className="space-y-1">
                                  {g.type === 'textarea' ? (
                                    <Textarea
                                      id={`opt-${g.id}`}
                                      rows={3}
                                      value={answers[g.id] || ''}
                                      onChange={(e) => setAnswer(g.id, e.target.value)}
                                      maxLength={g.maxLength}
                                      placeholder={g.placeholder}
                                      className={errorBorder}
                                    />
                                  ) : (
                                    <Input
                                      id={`opt-${g.id}`}
                                      type={g.type === 'number' ? 'number' : g.type === 'date' ? 'date' : 'text'}
                                      value={answers[g.id] || ''}
                                      onChange={(e) => setAnswer(g.id, e.target.value)}
                                      maxLength={g.maxLength}
                                      placeholder={g.placeholder}
                                      className={`h-11 ${errorBorder}`}
                                    />
                                  )}
                                  {(g.maxLength || g.help) && (
                                    <div className="flex items-center justify-between gap-2">
                                      {g.help && (
                                        <p className="text-xs text-muted-foreground">{g.help}</p>
                                      )}
                                      {g.maxLength && (
                                        <span className="shrink-0 text-xs text-muted-foreground">
                                          {(answers[g.id] || '').length}/{g.maxLength}{' '}
                                          {t('prod.chars', {
                                            s: (answers[g.id] || '').length > 1 ? 's' : '',
                                            p: (answers[g.id] || '').length > 1 ? 's' : '',
                                          })}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}

                              {(g.type === 'select' || g.type === 'symbol' || g.type === 'color') && (
                                <Select
                                  value={answers[g.id] || undefined}
                                  onValueChange={(v) => setAnswer(g.id, v)}
                                >
                                  <SelectTrigger
                                    id={`opt-${g.id}`}
                                    className={`h-11 w-full ${errorBorder}`}
                                  >
                                    <SelectValue placeholder={t('prod.choose')} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(g.choices || []).map((c) => (
                                      <SelectItem key={c.value} value={c.value}>
                                        <span className="flex items-center gap-2">
                                          {g.type === 'color' && c.value.startsWith('#') && (
                                            <span
                                              className="inline-block h-3 w-3 shrink-0 rounded-full border"
                                              style={{ backgroundColor: c.value }}
                                              aria-hidden="true"
                                            />
                                          )}
                                          {c.label}
                                          {c.priceDelta ? (
                                            <span className="text-xs font-medium text-primary">
                                              + {formatXOF(c.priceDelta)}
                                            </span>
                                          ) : null}
                                        </span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}

                              {g.type === 'upload' && (
                                <div className="space-y-2">
                                  <label
                                    htmlFor={`opt-${g.id}`}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                      e.preventDefault()
                                      const f = e.dataTransfer.files?.[0]
                                      if (f) void handleUpload(g, f)
                                    }}
                                    className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-4 py-4 text-center text-sm transition-colors hover:border-primary hover:bg-accent/40 ${
                                      missing[g.id] ? 'border-destructive' : ''
                                    } ${uploading[g.id] ? 'pointer-events-none opacity-60' : ''}`}
                                  >
                                    <input
                                      id={`opt-${g.id}`}
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp,image/gif"
                                      className="sr-only"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0]
                                        if (f) void handleUpload(g, f)
                                        e.target.value = ''
                                      }}
                                    />
                                    {uploading[g.id] ? (
                                      <Loader2
                                        className="h-5 w-5 animate-spin text-primary"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Upload
                                        className="h-5 w-5 text-primary"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>
                                      {answers[g.id] ? t('prod.upload.replace') : t('prod.upload.pick')}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {t('prod.upload.hint')}
                                    </span>
                                  </label>
                                  {answers[g.id] && (
                                    <div className="flex items-center gap-3">
                                      <span className="relative h-16 w-16 overflow-hidden rounded border">
                                        <Image
                                          src={answers[g.id]}
                                          alt={t('prod.upload.alt')}
                                          fill
                                          sizes="64px"
                                          className="object-cover"
                                        />
                                      </span>
                                      <p className="text-xs text-muted-foreground">
                                        {t('prod.upload.saved')}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}

                              {g.help && (g.type === 'select' || g.type === 'symbol' || g.type === 'color' || g.type === 'upload') && (
                                <p className="text-xs text-muted-foreground">{g.help}</p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Prix dynamique */}
                <div className="rounded-xl border bg-secondary/50 p-4 sm:p-5">
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                    {t('prod.summary.title')}
                  </h2>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{t('prod.summary.base')}</dt>
                      <dd className="font-medium">{formatXOF(product.basePrice)}</dd>
                    </div>
                    {product.customizable && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">{t('prod.summary.options')}</dt>
                        <dd className={customizationUnit > 0 ? 'font-medium text-primary' : 'text-muted-foreground'}>
                          + {formatXOF(customizationUnit)}
                        </dd>
                      </div>
                    )}
                    {variantUnit > 0 && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">{t('prod.variants')}</dt>
                        <dd className="font-medium text-primary">+ {formatXOF(variantUnit)}</dd>
                      </div>
                    )}
                    <Separator />
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="font-semibold">{t('prod.summary.unitTotal')}</dt>
                      <dd className="text-xl font-bold text-primary">{formatXOF(totalUnit)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10"
                        aria-label={t('prod.qty.decrease')}
                        disabled={quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <span
                        className="flex h-10 w-12 items-center justify-center rounded-md border text-sm font-semibold"
                        aria-live="polite"
                      >
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10"
                        aria-label={t('prod.qty.increase')}
                        onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {t('prod.qty.total', {
                          count: quantity,
                          s: quantity > 1 ? 's' : '',
                          p: quantity > 1 ? 's' : '',
                        })}
                      </p>
                      <p className="text-lg font-bold">{formatXOF(totalUnit * quantity)}</p>
                    </div>
                  </div>
                </div>

                {/* Actions principales */}
                {product.availability === 'custom_only' ? (
                  <Button asChild size="lg" className="h-12 w-full text-base">
                    <Link to="/sur-mesure">{t('prod.quote.cta')}</Link>
                  </Button>
                ) : (
                  <Button size="lg" className="h-12 w-full text-base" onClick={handleAddToCart}>
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                    {t('prod.add')} — {formatXOF(totalUnit * quantity)}
                  </Button>
                )}

                {/* Questions et partage */}
                <div className="grid gap-2 sm:grid-cols-2">
                  {settings?.whatsappNumber ? (
                    <Button asChild variant="outline" className="h-11">
                      <a
                        href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          t('prod.wa.message', { name: product.name })
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        {t('prod.askWa')}
                      </a>
                    </Button>
                  ) : (
                    <Button asChild variant="outline" className="h-11">
                      <Link to="/info/contact">{t('prod.ask')}</Link>
                    </Button>
                  )}
                  <Button variant="outline" className="h-11" onClick={handleShare}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    {t('prod.share')}
                  </Button>
                </div>

                {/* Matières, dimensions, entretien */}
                {(product.materials || product.dimensions || product.careInstructions) && (
                  <div className="rounded-xl border bg-card p-4">
                    <dl className="space-y-3 text-sm">
                      {product.materials && (
                        <div className="flex items-start gap-3">
                          <Layers className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <div>
                            <dt className="font-semibold">{t('prod.materials')}</dt>
                            <dd className="text-muted-foreground">{product.materials}</dd>
                          </div>
                        </div>
                      )}
                      {product.dimensions && (
                        <div className="flex items-start gap-3">
                          <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <div>
                            <dt className="font-semibold">{t('prod.dimensions')}</dt>
                            <dd className="text-muted-foreground">{product.dimensions}</dd>
                          </div>
                        </div>
                      )}
                      {product.careInstructions && (
                        <div className="flex items-start gap-3">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <div>
                            <dt className="font-semibold">{t('prod.care')}</dt>
                            <dd className="text-muted-foreground">{product.careInstructions}</dd>
                          </div>
                        </div>
                      )}
                    </dl>
                  </div>
                )}

                {/* Infos livraison */}
                <div className="flex items-start gap-3 rounded-xl border border-dashed bg-secondary/50 p-4 text-sm text-muted-foreground">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <p>
                    {t('prod.shippingNote')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Zoom plein écran */}
          <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
            <DialogContent className="max-w-4xl p-2 sm:p-3">
              <DialogHeader className="sr-only">
                <DialogTitle>{t('prod.zoom.title', { name: product.name })}</DialogTitle>
                <DialogDescription>
                  {t('prod.zoom.desc', { name: product.name })}
                </DialogDescription>
              </DialogHeader>
              {currentImage && (
                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-secondary sm:aspect-[4/3]">
                  <Image
                    src={currentImage}
                    alt={t('prod.zoom.alt', { name: product.name })}
                    fill
                    sizes="(max-width: 1024px) 100vw, 900px"
                    className="object-contain"
                  />
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* E. AVIS CLIENTS */}
          <section className="mx-auto w-full max-w-7xl px-4 py-12" aria-label={t('prod.reviews.aria')}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('prod.reviews.title')}</h2>
              <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
                <Button variant="outline" className="h-11" onClick={() => setReviewOpen(true)}>
                  <PenLine className="h-4 w-4" aria-hidden="true" />
                  {t('prod.review.cta')}
                </Button>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>{t('prod.review.cta')}</DialogTitle>
                    <DialogDescription>
                      {t('prod.review.desc', { name: product.name })}
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="review-name">{t('prod.review.name')}</Label>
                      <Input
                        id="review-name"
                        required
                        value={reviewName}
                        onChange={(e) => setReviewName(e.target.value)}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="review-rating">{t('prod.review.rating')}</Label>
                      <Select value={reviewRating} onValueChange={setReviewRating}>
                        <SelectTrigger id="review-rating" className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[5, 4, 3, 2, 1].map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              {t('prod.review.stars', {
                                n,
                                s: n > 1 ? 's' : '',
                                p: n > 1 ? 's' : '',
                              })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="review-text">{t('prod.review.text')}</Label>
                      <Textarea
                        id="review-text"
                        required
                        rows={4}
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder={t('prod.review.placeholder')}
                      />
                    </div>
                    <Button type="submit" className="h-11 w-full" disabled={reviewSending}>
                      {reviewSending && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      {t('prod.review.submit')}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            {reviews.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">
                {t('prod.review.empty')}
              </p>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {reviews.map((r) => (
                  <article key={r.id} className="rounded-xl border bg-card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{r.name}</p>
                      <StarRating rating={r.rating} />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-foreground/90">{r.text}</p>
                    <p className="mt-3 text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* F. PRODUITS SIMILAIRES */}
          {related.length > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 pb-14">
              <SectionTitle align="left" overline={t('prod.related.overline')} title={t('prod.related.title')} />
              <div className="-mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
