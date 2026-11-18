'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle,
  RefreshCw,
  Search,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react'
import { Link } from '@/lib/router'
import { api, ApiError, navigate } from '@/lib/api'
import { useI18n } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shop/empty-state'
import { ProductCard } from '@/components/shop/product-card'
import { SectionTitle } from '@/components/shop/section-title'
import type { Category, Product } from '@/lib/types'

type ProductsResponse = { products: Product[]; total: number; page: number; pages: number }

const SORT_OPTIONS = [
  { value: 'popularite', labelKey: 'cat.sort.popularite' },
  { value: 'nouveautes', labelKey: 'cat.sort.nouveautes' },
  { value: 'prix_asc', labelKey: 'cat.sort.prix_asc' },
  { value: 'prix_desc', labelKey: 'cat.sort.prix_desc' },
]

const AVAIL_OPTIONS = [
  { value: 'in_stock', labelKey: 'cat.avail.in_stock' },
  { value: 'made_to_order', labelKey: 'cat.avail.made_to_order' },
  { value: 'custom_only', labelKey: 'cat.avail.custom_only' },
]

export function CatalogView({
  query,
  categorySlug,
}: {
  query?: string
  categorySlug?: string
}) {
  const params = useMemo(() => new URLSearchParams(query || ''), [query])
  const { t } = useI18n()
  const q = params.get('q') || ''
  const sort = params.get('sort') || 'popularite'
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const avail = params.get('avail') || ''
  const custom = params.get('custom') === '1'

  /* Données */
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [categories, setCategories] = useState<Category[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)

  /* Champs locaux (recherche + prix) appliqués au hash à la soumission */
  const [qInput, setQInput] = useState(q)
  const [minInput, setMinInput] = useState(min)
  const [maxInput, setMaxInput] = useState(max)

  /* Resynchronisation des champs locaux à chaque changement de query du hash
     (ajustement d'état pendant le rendu, sans useEffect). */
  const [lastQuery, setLastQuery] = useState<string | undefined>(query)
  if (lastQuery !== query) {
    setLastQuery(query)
    setQInput(q)
    setMinInput(min)
    setMaxInput(max)
  }

  /* Clé de requête : le chargement est dérivé, sans setState synchrone dans l'effet. */
  const requestKey = `${query || ''}|${categorySlug || ''}|${reloadKey}`
  const [appliedKey, setAppliedKey] = useState('')
  const loading = appliedKey !== requestKey

  const currentCategory = useMemo(
    () => categories.find((c) => c.slug === categorySlug) || null,
    [categories, categorySlug]
  )

  const activeFilters =
    [q, min, max, avail].filter(Boolean).length + (custom ? 1 : 0)

  useEffect(() => {
    let cancelled = false
    api
      .get<{ categories: Category[] }>('/api/categories')
      .then((d) => {
        if (!cancelled) setCategories(d.categories)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const sp = new URLSearchParams(query || '')
    if (categorySlug) sp.set('cat', categorySlug)
    api
      .get<ProductsResponse>(`/api/products?${sp.toString()}`)
      .then((d) => {
        if (cancelled) return
        setProducts(d.products)
        setTotal(d.total)
        setPage(d.page)
        setPages(Math.max(1, d.pages))
        setFailed(false)
        setAppliedKey(requestKey)
      })
      .catch((err) => {
        if (cancelled) return
        setFailed(true)
        setAppliedKey(requestKey)
        toast.error(err instanceof ApiError ? err.message : t('cat.error.load'))
      })
    return () => {
      cancelled = true
    }
  }, [query, categorySlug, reloadKey, requestKey])

  /* Met à jour le hash : #/categorie/{slug}?params ou #/catalogue?params */
  const applyParams = (overrides: Record<string, string | null>, keepPage = false) => {
    const sp = new URLSearchParams(query || '')
    for (const [key, value] of Object.entries(overrides)) {
      if (value === null || value === '') sp.delete(key)
      else sp.set(key, value)
    }
    if (!keepPage) sp.delete('page')
    const qs = sp.toString()
    const base = categorySlug ? `/categorie/${categorySlug}` : '/catalogue'
    navigate(qs ? `${base}?${qs}` : base)
  }

  const handleCategoryChange = (value: string) => {
    const sp = new URLSearchParams(query || '')
    sp.delete('page')
    const qs = sp.toString()
    if (!value || value === 'all') {
      navigate(qs ? `/catalogue?${qs}` : '/catalogue')
    } else {
      navigate(qs ? `/categorie/${value}?${qs}` : `/categorie/${value}`)
    }
  }

  const retry = () => setReloadKey((k) => k + 1)

  /* Panneau de filtres (desktop : colonne latérale / mobile : panneau dépliable) */
  const renderFilters = (prefix: string) => (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          applyParams({ q: qInput.trim() || null })
        }}
        className="space-y-2"
      >
        <Label htmlFor={`${prefix}-search`}>{t('cat.filters.search')}</Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={`${prefix}-search`}
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder={t('cat.filters.placeholder')}
            className="h-11 pl-9"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11 w-full">
          {t('cat.filters.submit')}
        </Button>
      </form>

      <div className="space-y-2">
        <Label htmlFor={`${prefix}-category`}>{t('cat.filters.category')}</Label>
        <Select value={categorySlug || 'all'} onValueChange={handleCategoryChange}>
          <SelectTrigger id={`${prefix}-category`} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('cat.filters.allCategories')}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          applyParams({ min: minInput || null, max: maxInput || null })
        }}
        className="space-y-2"
      >
        <Label>Prix (FCFA)</Label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder={t('cat.filters.min')}
            aria-label={t('cat.filters.price.aria.min')}
            className="h-11"
          />
          <span className="text-muted-foreground" aria-hidden="true">
            —
          </span>
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder={t('cat.filters.max')}
            aria-label={t('cat.filters.price.aria.max')}
            className="h-11"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11 w-full">
          {t('cat.filters.applyPrice')}
        </Button>
      </form>

      <div className="space-y-2">
        <Label htmlFor={`${prefix}-avail`}>{t('cat.filters.availability')}</Label>
        <Select
          value={avail || 'all'}
          onValueChange={(v) => applyParams({ avail: v === 'all' ? null : v })}
        >
          <SelectTrigger id={`${prefix}-avail`} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('cat.filters.allAvail')}</SelectItem>
            {AVAIL_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {t(o.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id={`${prefix}-custom`}
          checked={custom}
          onCheckedChange={(v) => applyParams({ custom: v === true ? '1' : null })}
        />
        <Label htmlFor={`${prefix}-custom`} className="cursor-pointer text-sm font-normal">
          {t('cat.filters.customOnly')}
        </Label>
      </div>

      {activeFilters > 0 && (
        <Button asChild variant="ghost" className="h-11 w-full text-primary">
          <Link to={categorySlug ? `/categorie/${categorySlug}` : '/catalogue'}>
            {t('cat.filters.reset')}
          </Link>
        </Button>
      )}
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-10">
      {/* En-tête */}
      {categorySlug ? (
        <header className="mb-8">
          <nav aria-label={t('cat.breadcrumb')} className="mb-3 text-sm text-muted-foreground">
            <Link to="/catalogue" className="hover:text-primary">
              {t('nav.catalogue')}
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-foreground">{currentCategory?.name || t('cat.category')}</span>
          </nav>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {currentCategory?.name || t('cat.category')}
          </h1>
          {currentCategory?.description && (
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {currentCategory.description}
            </p>
          )}
          <div className="mt-4 h-0.5 w-16 bg-gold" aria-hidden="true" />
        </header>
      ) : (
        <SectionTitle
          overline={t('cat.overline')}
          title={t('cat.title')}
          subtitle={t('cat.subtitle')}
        />
      )}

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Colonne latérale desktop */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border bg-card p-5 custom-scrollbar">
            {renderFilters('desktop')}
          </div>
        </aside>

        <div>
          {/* Barre du haut */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" role="status">
              {loading
                ? t('common.loading')
                : currentCategory
                  ? t('cat.count.in', {
                      count: total,
                      s: total > 1 ? 's' : '',
                      p: total > 1 ? 's' : '',
                      name: currentCategory.name,
                    })
                  : t('home.cat.count', { count: total, s: total > 1 ? 's' : '', p: total > 1 ? 's' : '' })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-11 lg:hidden"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {t('cat.filters.button')}
                {activeFilters > 0 && (
                  <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {activeFilters}
                  </span>
                )}
              </Button>
              <div className="w-[190px]">
                <Select
                  value={sort}
                  onValueChange={(v) => applyParams({ sort: v === 'popularite' ? null : v })}
                >
                  <SelectTrigger aria-label={t('cat.sort.aria')} className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {t(o.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Panneau de filtres mobile */}
          {filtersOpen && (
            <div className="mb-6 rounded-xl border bg-card p-5 lg:hidden">
              {renderFilters('mobile')}
            </div>
          )}

          {/* Contenu */}
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : failed ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent">
                <AlertTriangle className="h-7 w-7 text-primary" aria-hidden="true" />
              </span>
              <h2 className="font-display text-lg font-semibold">
                {t('cat.error.title')}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {t('home.error.text')}
              </p>
              <Button onClick={retry} className="mt-5 h-11">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {t('home.error.retry')}
              </Button>
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('cat.empty.title')}
              description={t('cat.empty.text')}
              actionLabel={t('cat.filters.reset')}
              actionTo={categorySlug ? `/categorie/${categorySlug}` : '/catalogue'}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {products.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 4} />
                ))}
              </div>
              {pages > 1 && (
                <nav
                  className="mt-10 flex items-center justify-center gap-3 sm:gap-4"
                  aria-label={t('cat.pagination.aria')}
                >
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={page <= 1}
                    onClick={() => applyParams({ page: String(page - 1) }, true)}
                  >
                    {t('cat.prev')}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {t('cat.page', { page, pages })}
                  </span>
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={page >= pages}
                    onClick={() => applyParams({ page: String(page + 1) }, true)}
                  >
                    {t('cat.next')}
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
