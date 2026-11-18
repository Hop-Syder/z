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
  { value: 'popularite', label: 'Popularité' },
  { value: 'nouveautes', label: 'Nouveautés' },
  { value: 'prix_asc', label: 'Prix croissant' },
  { value: 'prix_desc', label: 'Prix décroissant' },
]

const AVAIL_OPTIONS = [
  { value: 'in_stock', label: 'Disponible immédiatement' },
  { value: 'made_to_order', label: 'Fabriqué sur commande' },
  { value: 'custom_only', label: 'Entièrement sur mesure' },
]

export function CatalogView({
  query,
  categorySlug,
}: {
  query?: string
  categorySlug?: string
}) {
  const params = useMemo(() => new URLSearchParams(query || ''), [query])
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
        toast.error(err instanceof ApiError ? err.message : 'Impossible de charger le catalogue.')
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
        <Label htmlFor={`${prefix}-search`}>Recherche</Label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={`${prefix}-search`}
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="Un prénom, un bijou, une idée…"
            className="h-11 pl-9"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11 w-full">
          Rechercher
        </Button>
      </form>

      <div className="space-y-2">
        <Label htmlFor={`${prefix}-category`}>Catégorie</Label>
        <Select value={categorySlug || 'all'} onValueChange={handleCategoryChange}>
          <SelectTrigger id={`${prefix}-category`} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les catégories</SelectItem>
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
            placeholder="Min"
            aria-label="Prix minimum en FCFA"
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
            placeholder="Max"
            aria-label="Prix maximum en FCFA"
            className="h-11"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11 w-full">
          Appliquer le prix
        </Button>
      </form>

      <div className="space-y-2">
        <Label htmlFor={`${prefix}-avail`}>Disponibilité</Label>
        <Select
          value={avail || 'all'}
          onValueChange={(v) => applyParams({ avail: v === 'all' ? null : v })}
        >
          <SelectTrigger id={`${prefix}-avail`} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            {AVAIL_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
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
          Personnalisables uniquement
        </Label>
      </div>

      {activeFilters > 0 && (
        <Button asChild variant="ghost" className="h-11 w-full text-primary">
          <Link to={categorySlug ? `/categorie/${categorySlug}` : '/catalogue'}>
            Réinitialiser les filtres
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
          <nav aria-label="Fil d'Ariane" className="mb-3 text-sm text-muted-foreground">
            <Link to="/catalogue" className="hover:text-primary">
              Catalogue
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-foreground">{currentCategory?.name || 'Catégorie'}</span>
          </nav>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {currentCategory?.name || 'Catégorie'}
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
          overline="Catalogue"
          title="Toutes nos créations"
          subtitle="Bijoux gravés, tableaux personnalisés et objets uniques : trouvez la création qui vous ressemble."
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
                ? 'Chargement…'
                : `${total} création${total > 1 ? 's' : ''}${currentCategory ? ` dans « ${currentCategory.name} »` : ''}`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-11 lg:hidden"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Filtres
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
                  <SelectTrigger aria-label="Trier les produits" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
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
                Impossible de charger le catalogue
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Vérifiez votre connexion internet puis réessayez.
              </p>
              <Button onClick={retry} className="mt-5 h-11">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Réessayer
              </Button>
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Aucune création ne correspond à votre recherche"
              description="Essayez d'élargir vos critères : modifiez la recherche, la fourchette de prix, la disponibilité ou la catégorie."
              actionLabel="Réinitialiser les filtres"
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
                  aria-label="Pagination du catalogue"
                >
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={page <= 1}
                    onClick={() => applyParams({ page: String(page - 1) }, true)}
                  >
                    Précédent
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} sur {pages}
                  </span>
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={page >= pages}
                    onClick={() => applyParams({ page: String(page + 1) }, true)}
                  >
                    Suivant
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
