'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Archive, ImagePlus, Package, Pencil, Plus, RotateCcw, Tags, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { formatXOF } from '@/lib/format'
import { AVAILABILITY } from '@/lib/constants'
import type { Category, OptionChoice, OptionGroup, Product, ProductColor, VariantGroup } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyState, Field, LoadingState, reportAdminError, type AdminSectionProps } from '@/components/admin/admin-shared'

/* ---------------------------------- Utils ---------------------------------- */

function slugifyId(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

const AVAILABILITY_VALUES = ['in_stock', 'made_to_order', 'custom_only'] as const

const OPTION_TYPE_LABELS: Record<OptionGroup['type'], string> = {
  text: 'Texte court',
  textarea: 'Texte long',
  select: 'Liste de choix',
  color: 'Choix de couleur',
  symbol: 'Symbole ou pictogramme',
  upload: 'Fichier (photo)',
  date: 'Date',
  number: 'Nombre',
}

const CHOICE_TYPES: OptionGroup['type'][] = ['select', 'color', 'symbol']

/* ------------------------------- État du formulaire ------------------------------- */

type ProductDraft = {
  name: string
  shortDescription: string
  description: string
  basePrice: string
  stock: string
  fabricationDays: string
  materials: string
  dimensions: string
  careInstructions: string
  availability: (typeof AVAILABILITY_VALUES)[number]
  categoryId: string
  customizable: boolean
  featured: boolean
  isNew: boolean
  bestSeller: boolean
  active: boolean
  demo: boolean
  images: string[]
  colors: ProductColor[]
  variants: VariantGroup[]
  optionsConfig: OptionGroup[]
}

const EMPTY_DRAFT: ProductDraft = {
  name: '',
  shortDescription: '',
  description: '',
  basePrice: '',
  stock: '0',
  fabricationDays: '7',
  materials: '',
  dimensions: '',
  careInstructions: '',
  availability: 'made_to_order',
  categoryId: '',
  customizable: false,
  featured: false,
  isNew: false,
  bestSeller: false,
  active: true,
  demo: false,
  images: [],
  colors: [],
  variants: [],
  optionsConfig: [],
}

function productToDraft(p: Product): ProductDraft {
  return {
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    basePrice: String(p.basePrice),
    stock: String(p.stock),
    fabricationDays: String(p.fabricationDays),
    materials: p.materials,
    dimensions: p.dimensions,
    careInstructions: p.careInstructions,
    availability: p.availability,
    categoryId: p.categoryId || '',
    customizable: p.customizable,
    featured: p.featured,
    isNew: p.isNew,
    bestSeller: p.bestSeller,
    active: p.active,
    demo: p.demo,
    images: [...p.images],
    colors: p.colors.map((c) => ({ ...c })),
    variants: p.variants.map((v) => ({ ...v, choices: v.choices.map((c) => ({ ...c })) })),
    optionsConfig: p.optionsConfig.map((o) => ({ ...o, choices: (o.choices || []).map((c) => ({ ...c })) })),
  }
}

type CategoryDraft = { name: string; description: string; image: string; order: string; active: boolean }

const EMPTY_CATEGORY: CategoryDraft = { name: '', description: '', image: '', order: '99', active: true }

/* --------------------------------- Composant --------------------------------- */

type AdminProductsProps = AdminSectionProps & { initialTab?: 'products' | 'categories' }

export function AdminProducts({ initialTab = 'products', onUnauthorized }: AdminProductsProps) {
  const [tab, setTab] = useState<'products' | 'categories'>(initialTab)

  /* ----- Produits ----- */
  const [products, setProducts] = useState<Product[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [publicCats, setPublicCats] = useState<Category[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT)
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState<Product | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  /* ----- Catégories ----- */
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [catDraft, setCatDraft] = useState<CategoryDraft>(EMPTY_CATEGORY)
  const [catUploading, setCatUploading] = useState(false)
  const [catSaving, setCatSaving] = useState(false)
  const [catDeleteTarget, setCatDeleteTarget] = useState<Category | null>(null)
  const catFileInputRef = useRef<HTMLInputElement>(null)

  const fetchProducts = useCallback(() => {
    api
      .get<{ products: Product[] }>('/api/admin/products')
      .then((d) => {
        setProducts(d.products)
        setLoadingProducts(false)
      })
      .catch((err: unknown) => {
        setLoadingProducts(false)
        reportAdminError(err, onUnauthorized)
      })
  }, [onUnauthorized])

  const fetchCategories = useCallback(() => {
    api
      .get<{ categories: Category[] }>('/api/admin/categories')
      .then((d) => {
        setCategories(d.categories)
        setLoadingCategories(false)
      })
      .catch((err: unknown) => {
        setLoadingCategories(false)
        reportAdminError(err, onUnauthorized)
      })
  }, [onUnauthorized])

  const fetchPublicCategories = useCallback(() => {
    api
      .get<{ categories: Category[] }>('/api/categories')
      .then((d) => setPublicCats(d.categories))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    fetchPublicCategories()
  }, [fetchProducts, fetchCategories, fetchPublicCategories])

  const patchDraft = (p: Partial<ProductDraft>) => setDraft((d) => ({ ...d, ...p }))

  /* ----------------------------- Images produit ----------------------------- */

  function handleProductFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    setUploading(true)
    api
      .post<{ ok: boolean; url: string }>('/api/upload', fd)
      .then((res) => {
        setDraft((d) => ({ ...d, images: [...d.images, res.url].slice(0, 8) }))
        toast.success('Image importée.')
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Import de l’image impossible.'))
      .finally(() => {
        setUploading(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
      })
  }

  function addProductImageUrl() {
    const url = imageUrl.trim()
    if (!url) return
    setDraft((d) => ({ ...d, images: [...d.images, url].slice(0, 8) }))
    setImageUrl('')
  }

  function removeProductImage(idx: number) {
    setDraft((d) => ({ ...d, images: d.images.filter((_, i) => i !== idx) }))
  }

  /* ----------------------------- Couleurs produit ---------------------------- */

  function addColor() {
    setDraft((d) => ({ ...d, colors: [...d.colors, { value: '#', label: '' }] }))
  }

  function updateColor(idx: number, p: Partial<ProductColor>) {
    setDraft((d) => ({ ...d, colors: d.colors.map((c, i) => (i === idx ? { ...c, ...p } : c)) }))
  }

  function removeColor(idx: number) {
    setDraft((d) => ({ ...d, colors: d.colors.filter((_, i) => i !== idx) }))
  }

  /* ------------------------------- Variantes -------------------------------- */

  function addVariant() {
    setDraft((d) => ({ ...d, variants: [...d.variants, { id: '', label: '', choices: [] }] }))
  }

  function updateVariant(idx: number, p: Partial<VariantGroup>) {
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v, i) => {
        if (i !== idx) return v
        const next = { ...v, ...p }
        if (p.label !== undefined) next.id = slugifyId(p.label)
        return next
      }),
    }))
  }

  function removeVariant(idx: number) {
    setDraft((d) => ({ ...d, variants: d.variants.filter((_, i) => i !== idx) }))
  }

  function addVariantChoice(vIdx: number) {
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v, i) => (i === vIdx ? { ...v, choices: [...v.choices, { value: '', label: '' }] } : v)),
    }))
  }

  function updateVariantChoice(vIdx: number, cIdx: number, p: Partial<OptionChoice>) {
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v, i) =>
        i === vIdx ? { ...v, choices: v.choices.map((c, j) => (j === cIdx ? { ...c, ...p } : c)) } : v
      ),
    }))
  }

  function removeVariantChoice(vIdx: number, cIdx: number) {
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v, i) => (i === vIdx ? { ...v, choices: v.choices.filter((_, j) => j !== cIdx) } : v)),
    }))
  }

  /* ------------------------ Options de personnalisation ---------------------- */

  function addOption() {
    setDraft((d) => ({
      ...d,
      optionsConfig: [...d.optionsConfig, { id: '', label: '', type: 'text', required: false, priceDelta: 0, perCharPrice: 0, choices: [], showPreview: false }],
    }))
  }

  function updateOption(idx: number, p: Partial<OptionGroup>) {
    setDraft((d) => ({
      ...d,
      optionsConfig: d.optionsConfig.map((o, i) => {
        if (i !== idx) return o
        const next = { ...o, ...p }
        if (p.label !== undefined) next.id = slugifyId(p.label)
        return next
      }),
    }))
  }

  function removeOption(idx: number) {
    setDraft((d) => ({ ...d, optionsConfig: d.optionsConfig.filter((_, i) => i !== idx) }))
  }

  function addOptionChoice(oIdx: number) {
    setDraft((d) => ({
      ...d,
      optionsConfig: d.optionsConfig.map((o, i) =>
        i === oIdx ? { ...o, choices: [...(o.choices || []), { value: '', label: '', priceDelta: 0 }] } : o
      ),
    }))
  }

  function updateOptionChoice(oIdx: number, cIdx: number, p: Partial<OptionChoice>) {
    setDraft((d) => ({
      ...d,
      optionsConfig: d.optionsConfig.map((o, i) =>
        i === oIdx ? { ...o, choices: (o.choices || []).map((c, j) => (j === cIdx ? { ...c, ...p } : c)) } : o
      ),
    }))
  }

  function removeOptionChoice(oIdx: number, cIdx: number) {
    setDraft((d) => ({
      ...d,
      optionsConfig: d.optionsConfig.map((o, i) =>
        i === oIdx ? { ...o, choices: (o.choices || []).filter((_, j) => j !== cIdx) } : o
      ),
    }))
  }

  /* ----------------------------- Enregistrement ------------------------------ */

  function openCreate() {
    setEditing(null)
    setDraft(EMPTY_DRAFT)
    setImageUrl('')
    setDialogOpen(true)
  }

  function openEdit(p: Product) {
    setEditing(p)
    setDraft(productToDraft(p))
    setImageUrl('')
    setDialogOpen(true)
  }

  function handleSaveProduct() {
    if (!draft.name.trim()) {
      toast.error('Le nom du produit est requis.')
      return
    }
    const basePrice = Number(draft.basePrice)
    if (!draft.basePrice || !Number.isFinite(basePrice) || basePrice <= 0) {
      toast.error('Le prix de base est requis : saisissez un nombre supérieur à 0.')
      return
    }
    if (draft.customizable && draft.optionsConfig.filter((o) => o.label.trim()).length === 0) {
      toast.warning('Ce produit est personnalisable mais n\'a aucune option configurée')
    }

    const payload = {
      name: draft.name.trim(),
      shortDescription: draft.shortDescription,
      description: draft.description,
      basePrice,
      stock: Number(draft.stock) || 0,
      fabricationDays: Number(draft.fabricationDays) || 7,
      materials: draft.materials,
      dimensions: draft.dimensions,
      careInstructions: draft.careInstructions,
      availability: draft.availability,
      categoryId: draft.categoryId || null,
      customizable: draft.customizable,
      featured: draft.featured,
      isNew: draft.isNew,
      bestSeller: draft.bestSeller,
      active: draft.active,
      demo: draft.demo,
      images: draft.images,
      colors: draft.colors
        .filter((c) => c.label.trim() || c.value.trim())
        .map((c) => ({ value: c.value.trim() || slugifyId(c.label), label: c.label.trim() || c.value.trim() })),
      variants: draft.variants
        .filter((v) => v.label.trim())
        .map((v, i) => ({
          id: v.id || slugifyId(v.label) || `variante-${i + 1}`,
          label: v.label.trim(),
          choices: v.choices
            .filter((c) => c.label.trim() || c.value.trim())
            .map((c) => ({ value: c.value.trim() || slugifyId(c.label), label: c.label.trim(), priceDelta: Number(c.priceDelta) || 0 })),
        })),
      optionsConfig: draft.optionsConfig
        .filter((o) => o.label.trim())
        .map((o, i) => ({
          ...o,
          id: o.id || slugifyId(o.label) || `option-${i + 1}`,
          label: o.label.trim(),
          priceDelta: Number(o.priceDelta) || 0,
          perCharPrice: Number(o.perCharPrice) || 0,
          choices: (o.choices || [])
            .filter((c) => c.label.trim() || c.value.trim())
            .map((c) => ({ value: c.value.trim() || slugifyId(c.label), label: c.label.trim(), priceDelta: Number(c.priceDelta) || 0 })),
        })),
    }

    setSaving(true)
    const request = editing
      ? api.put(`/api/admin/products/${editing.id}`, payload)
      : api.post('/api/admin/products', payload)
    request
      .then(() => {
        toast.success(editing ? 'Produit mis à jour.' : 'Produit créé.')
        setDialogOpen(false)
        fetchProducts()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setSaving(false))
  }

  function handleArchive() {
    if (!archiveTarget) return
    api
      .del<{ ok: boolean; message?: string }>(`/api/admin/products/${archiveTarget.id}`)
      .then((res) => {
        toast.success(res.message || 'Produit archivé.')
        setArchiveTarget(null)
        fetchProducts()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  function handleReactivate(p: Product) {
    api
      .put(`/api/admin/products/${p.id}`, { active: true })
      .then(() => {
        toast.success('Produit réactivé.')
        fetchProducts()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  /* ------------------------------- Catégories -------------------------------- */

  function openCatCreate() {
    setEditingCat(null)
    setCatDraft(EMPTY_CATEGORY)
    setCatDialogOpen(true)
  }

  function openCatEdit(c: Category) {
    setEditingCat(c)
    setCatDraft({ name: c.name, description: c.description, image: c.image, order: String(c.order), active: c.active })
    setCatDialogOpen(true)
  }

  function handleCatFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    setCatUploading(true)
    api
      .post<{ ok: boolean; url: string }>('/api/upload', fd)
      .then((res) => {
        setCatDraft((d) => ({ ...d, image: res.url }))
        toast.success('Image importée.')
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Import de l’image impossible.'))
      .finally(() => {
        setCatUploading(false)
        if (catFileInputRef.current) catFileInputRef.current.value = ''
      })
  }

  function handleSaveCategory() {
    if (!catDraft.name.trim()) {
      toast.error('Le nom de la catégorie est requis.')
      return
    }
    const payload = {
      name: catDraft.name.trim(),
      description: catDraft.description,
      image: catDraft.image,
      order: Number(catDraft.order) || 99,
      active: catDraft.active,
    }
    setCatSaving(true)
    const request = editingCat
      ? api.put(`/api/admin/categories/${editingCat.id}`, payload)
      : api.post('/api/admin/categories', payload)
    request
      .then(() => {
        toast.success(editingCat ? 'Catégorie mise à jour.' : 'Catégorie créée.')
        setCatDialogOpen(false)
        fetchCategories()
        fetchPublicCategories()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized, 'Enregistrement impossible.'))
      .finally(() => setCatSaving(false))
  }

  function handleDeleteCategory() {
    if (!catDeleteTarget) return
    api
      .del(`/api/admin/categories/${catDeleteTarget.id}`)
      .then(() => {
        toast.success('Catégorie supprimée.')
        setCatDeleteTarget(null)
        fetchCategories()
        fetchPublicCategories()
      })
      .catch((err: unknown) => reportAdminError(err, onUnauthorized))
  }

  /* --------------------------------- Rendu ---------------------------------- */

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as 'products' | 'categories')} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList>
          <TabsTrigger value="products" className="gap-1.5">
            <Package className="h-4 w-4" aria-hidden /> Produits
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5">
            <Tags className="h-4 w-4" aria-hidden /> Catégories
          </TabsTrigger>
        </TabsList>
        {tab === 'products' ? (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden /> Nouveau produit
          </Button>
        ) : (
          <Button onClick={openCatCreate}>
            <Plus className="h-4 w-4" aria-hidden /> Nouvelle catégorie
          </Button>
        )}
      </div>

      {/* ------------------------------ ONGLET PRODUITS ------------------------------ */}
      <TabsContent value="products" className="space-y-4">
        {loadingProducts ? (
          <LoadingState label="Chargement des produits…" />
        ) : products.length === 0 ? (
          <EmptyState
            title="Aucun produit pour le moment"
            description="Créez votre première création pour commencer à vendre dans la boutique."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card custom-scrollbar">
            <Table className="min-w-[860px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Produit</TableHead>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Disponibilité</TableHead>
                  <TableHead>Personnalisable</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const meta = AVAILABILITY[p.availability]
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="pl-4">
                        <div className="flex min-w-[190px] items-center gap-3">
                          {p.images[0] ? (
                            <img
                              src={p.images[0]}
                              alt={`Miniature de ${p.name}`}
                              className="h-10 w-10 rounded-md border object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted">
                              <ImagePlus className="h-4 w-4 text-muted-foreground" aria-hidden />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-semibold">{p.name}</p>
                            <p className="max-w-[220px] truncate text-xs text-muted-foreground">{p.slug}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.categoryName || '—'}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm font-semibold">{formatXOF(p.basePrice)}</TableCell>
                      <TableCell className="text-sm">{p.stock}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${
                            meta?.badge || 'border-stone-300 bg-stone-100 text-stone-800'
                          }`}
                        >
                          {meta?.label || p.availability}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={p.customizable}
                          disabled
                          aria-label={p.customizable ? `Personnalisable : ${p.name}` : `Non personnalisable : ${p.name}`}
                          className="opacity-80"
                        />
                      </TableCell>
                      <TableCell>
                        {p.active ? (
                          <Badge className="border-emerald-300 bg-emerald-100 text-emerald-800" variant="outline">
                            Actif
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-stone-300 bg-stone-100 text-stone-600">
                            Archivé
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="inline-flex justify-end gap-1">
                          <Button variant="ghost" size="icon" aria-label={`Modifier le produit ${p.name}`} onClick={() => openEdit(p)}>
                            <Pencil className="h-4 w-4" aria-hidden />
                          </Button>
                          {p.active ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Archiver le produit ${p.name}`}
                              onClick={() => setArchiveTarget(p)}
                            >
                              <Archive className="h-4 w-4 text-muted-foreground" aria-hidden />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Réactiver le produit ${p.name}`}
                              onClick={() => handleReactivate(p)}
                            >
                              <RotateCcw className="h-4 w-4 text-muted-foreground" aria-hidden />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>

      {/* ---------------------------- ONGLET CATÉGORIES ---------------------------- */}
      <TabsContent value="categories" className="space-y-4">
        {loadingCategories ? (
          <LoadingState label="Chargement des catégories…" />
        ) : categories.length === 0 ? (
          <EmptyState
            title="Aucune catégorie"
            description="Créez des catégories pour organiser votre catalogue (bijoux, tableaux, textile…)."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card custom-scrollbar">
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Nom</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Ordre</TableHead>
                  <TableHead>Produits</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        {c.image ? (
                          <img src={c.image} alt={`Image de ${c.name}`} className="h-9 w-9 rounded-md border object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-md border bg-muted">
                            <Tags className="h-4 w-4 text-muted-foreground" aria-hidden />
                          </span>
                        )}
                        <span className="text-sm font-semibold">{c.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.slug}</TableCell>
                    <TableCell className="text-sm">{c.order}</TableCell>
                    <TableCell className="text-sm">{c.productCount ?? 0}</TableCell>
                    <TableCell>
                      {c.active ? (
                        <Badge className="border-emerald-300 bg-emerald-100 text-emerald-800" variant="outline">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-stone-300 bg-stone-100 text-stone-600">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <div className="inline-flex justify-end gap-1">
                        <Button variant="ghost" size="icon" aria-label={`Modifier la catégorie ${c.name}`} onClick={() => openCatEdit(c)}>
                          <Pencil className="h-4 w-4" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Supprimer la catégorie ${c.name}`}
                          onClick={() => setCatDeleteTarget(c)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>

      {/* --------------------------- DIALOGUE PRODUIT --------------------------- */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier le produit' : 'Nouveau produit'}</DialogTitle>
            <DialogDescription>
              Le nom et le prix de base sont obligatoires. Les autres champs enrichissent la fiche produit du site.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[80vh] space-y-6 overflow-y-auto pr-1 custom-scrollbar">
            {/* Informations générales */}
            <section className="space-y-4">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Informations générales</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nom du produit *">
                  <Input
                    value={draft.name}
                    onChange={(e) => patchDraft({ name: e.target.value })}
                    placeholder="Ex : Bracelet cuir gravé prénom"
                  />
                </Field>
                <Field label="Catégorie">
                  <Select value={draft.categoryId || 'none'} onValueChange={(v) => patchDraft({ categoryId: v === 'none' ? '' : v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choisir une catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sans catégorie</SelectItem>
                      {publicCats.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label="Description courte">
                <Input
                  value={draft.shortDescription}
                  onChange={(e) => patchDraft({ shortDescription: e.target.value })}
                  placeholder="Une phrase d'accroche affichée sous le titre"
                />
              </Field>
              <Field label="Description complète">
                <Textarea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => patchDraft({ description: e.target.value })}
                  placeholder="Racontez l'histoire de la création, les savoir-faire utilisés, les finitions…"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Matières">
                  <Input value={draft.materials} onChange={(e) => patchDraft({ materials: e.target.value })} placeholder="Cuir pleine fleur, laiton doré…" />
                </Field>
                <Field label="Dimensions">
                  <Input value={draft.dimensions} onChange={(e) => patchDraft({ dimensions: e.target.value })} placeholder="18 cm x 2 cm" />
                </Field>
                <Field label="Entretien">
                  <Input value={draft.careInstructions} onChange={(e) => patchDraft({ careInstructions: e.target.value })} placeholder="Éviter l'eau, nourrir le cuir…" />
                </Field>
                <Field label="Disponibilité">
                  <Select
                    value={draft.availability}
                    onValueChange={(v) => patchDraft({ availability: v as ProductDraft['availability'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AVAILABILITY_VALUES.map((v) => (
                        <SelectItem key={v} value={v}>
                          {AVAILABILITY[v].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </section>

            {/* Prix et stock */}
            <section className="space-y-4">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Prix, stock et délais</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Prix de base (FCFA) *">
                  <Input
                    type="number"
                    min="0"
                    value={draft.basePrice}
                    onChange={(e) => patchDraft({ basePrice: e.target.value })}
                    placeholder="15000"
                  />
                </Field>
                <Field label="Stock">
                  <Input type="number" min="0" value={draft.stock} onChange={(e) => patchDraft({ stock: e.target.value })} />
                </Field>
                <Field label="Fabrication (jours)">
                  <Input
                    type="number"
                    min="0"
                    value={draft.fabricationDays}
                    onChange={(e) => patchDraft({ fabricationDays: e.target.value })}
                  />
                </Field>
              </div>
            </section>

            {/* Images */}
            <section className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Images (8 maximum)</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://… ou /uploads/…"
                  aria-label="URL de l'image"
                />
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={addProductImageUrl} disabled={!imageUrl.trim()}>
                    Ajouter
                  </Button>
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    {uploading ? 'Import…' : 'Importer un fichier'}
                  </Button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleProductFile} aria-label="Importer une image" />
                </div>
              </div>
              {draft.images.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {draft.images.map((img, i) => (
                    <div key={`${img}-${i}`} className="relative">
                      <img src={img} alt={`Image ${i + 1} du produit`} className="h-20 w-20 rounded-md border object-cover" />
                      {i === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-noir px-1.5 py-0.5 text-[10px] font-semibold text-gold">
                          Principale
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeProductImage(i)}
                        aria-label={`Supprimer l'image ${i + 1}`}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border bg-card text-muted-foreground shadow-sm hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Aucune image. La première image ajoutée sera l&apos;image principale.</p>
              )}
            </section>

            {/* Couleurs */}
            <section className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Couleurs proposées</p>
              {draft.colors.map((c, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <Input
                    className="w-28"
                    value={c.value}
                    onChange={(e) => updateColor(i, { value: e.target.value })}
                    placeholder="Valeur (ex : #C9A227)"
                    aria-label="Valeur de la couleur"
                  />
                  <Input
                    className="flex-1"
                    value={c.label}
                    onChange={(e) => updateColor(i, { label: e.target.value })}
                    placeholder="Libellé affiché (ex : Doré ancien)"
                    aria-label="Libellé de la couleur"
                  />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer la couleur ${i + 1}`} onClick={() => removeColor(i)}>
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addColor}>
                <Plus className="h-4 w-4" aria-hidden /> Ajouter une couleur
              </Button>
            </section>

            {/* Variantes */}
            <section className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Variantes (taille, finition…)
              </p>
              {draft.variants.map((v, vi) => (
                <div key={vi} className="space-y-3 rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <Input
                      className="flex-1"
                      value={v.label}
                      onChange={(e) => updateVariant(vi, { label: e.target.value })}
                      placeholder="Nom de la variante (ex : Taille)"
                      aria-label="Nom du groupe de variantes"
                    />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer la variante ${v.label || vi + 1}`} onClick={() => removeVariant(vi)}>
                      <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                    </Button>
                  </div>
                  {v.choices.map((c, ci) => (
                    <div key={ci} className="flex flex-wrap items-center gap-2 pl-3">
                      <Input
                        className="flex-1"
                        value={c.label}
                        onChange={(e) => updateVariantChoice(vi, ci, { label: e.target.value })}
                        placeholder="Libellé (ex : L)"
                        aria-label="Libellé du choix"
                      />
                      <Input
                        type="number"
                        className="w-36"
                        value={String(c.priceDelta ?? '')}
                        onChange={(e) => updateVariantChoice(vi, ci, { priceDelta: Number(e.target.value) || 0 })}
                        placeholder="Supplément (FCFA)"
                        aria-label="Supplément de prix du choix"
                      />
                      <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer le choix ${c.label || ci + 1}`} onClick={() => removeVariantChoice(vi, ci)}>
                        <X className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" className="ml-3" onClick={() => addVariantChoice(vi)}>
                    <Plus className="h-4 w-4" aria-hidden /> Ajouter un choix
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                <Plus className="h-4 w-4" aria-hidden /> Ajouter une variante
              </Button>
            </section>

            {/* Options de personnalisation */}
            <section className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Options de personnalisation
              </p>
              {draft.optionsConfig.map((o, oi) => (
                <div key={oi} className="space-y-3 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="flex-1"
                      value={o.label}
                      onChange={(e) => updateOption(oi, { label: e.target.value })}
                      placeholder="Prénom à graver"
                      aria-label="Nom de l'option"
                    />
                    <Select value={o.type} onValueChange={(v) => updateOption(oi, { type: v as OptionGroup['type'] })}>
                      <SelectTrigger className="w-44" aria-label="Type d'option">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(OPTION_TYPE_LABELS) as OptionGroup['type'][]).map((t) => (
                          <SelectItem key={t} value={t}>
                            {OPTION_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer l'option ${o.label || oi + 1}`} onClick={() => removeOption(oi)}>
                      <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Aide affichée au client">
                      <Input
                        value={o.help || ''}
                        onChange={(e) => updateOption(oi, { help: e.target.value })}
                        placeholder="Ex : 12 caractères maximum"
                      />
                    </Field>
                    <Field label="Longueur maximale">
                      <Input
                        type="number"
                        min="0"
                        value={o.maxLength === undefined ? '' : String(o.maxLength)}
                        onChange={(e) => updateOption(oi, { maxLength: e.target.value === '' ? undefined : Number(e.target.value) })}
                        placeholder="Ex : 12"
                      />
                    </Field>
                    <Field label="Supplément fixe (FCFA)">
                      <Input
                        type="number"
                        min="0"
                        value={String(o.priceDelta ?? '')}
                        onChange={(e) => updateOption(oi, { priceDelta: Number(e.target.value) || 0 })}
                        placeholder="0"
                      />
                    </Field>
                    <Field label="Prix par caractère (FCFA)">
                      <Input
                        type="number"
                        min="0"
                        value={String(o.perCharPrice ?? '')}
                        onChange={(e) => updateOption(oi, { perCharPrice: Number(e.target.value) || 0 })}
                        placeholder="Ex : 250"
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-6">
                    <label className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={!!o.required}
                        onCheckedChange={(checked) => updateOption(oi, { required: checked })}
                        aria-label={`Option requise : ${o.label}`}
                      />
                      Champ requis
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={!!o.showPreview}
                        onCheckedChange={(checked) => updateOption(oi, { showPreview: checked })}
                        aria-label={`Afficher dans l'aperçu : ${o.label}`}
                      />
                      Afficher dans l&apos;aperçu
                    </label>
                  </div>
                  {CHOICE_TYPES.includes(o.type) && (
                    <div className="space-y-2 rounded-md bg-secondary p-3">
                      <p className="text-xs font-semibold text-muted-foreground">Choix proposés</p>
                      {(o.choices || []).map((c, ci) => (
                        <div key={ci} className="flex flex-wrap items-center gap-2">
                          <Input
                            className="flex-1"
                            value={c.label}
                            onChange={(e) => updateOptionChoice(oi, ci, { label: e.target.value })}
                            placeholder="Libellé (ex : Or rose)"
                            aria-label="Libellé du choix"
                          />
                          <Input
                            type="number"
                            className="w-36"
                            value={String(c.priceDelta ?? '')}
                            onChange={(e) => updateOptionChoice(oi, ci, { priceDelta: Number(e.target.value) || 0 })}
                            placeholder="Supplément (FCFA)"
                            aria-label="Supplément de prix du choix"
                          />
                          <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer le choix ${c.label || ci + 1}`} onClick={() => removeOptionChoice(oi, ci)}>
                            <X className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={() => addOptionChoice(oi)}>
                        <Plus className="h-4 w-4" aria-hidden /> Ajouter un choix
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-4 w-4" aria-hidden /> Ajouter une option
              </Button>
            </section>

            {/* Visibilité */}
            <section className="space-y-3">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Mise en avant</p>
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.customizable} onCheckedChange={(v) => patchDraft({ customizable: v })} aria-label="Produit personnalisable" />
                  Personnalisable (configurateur)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.featured} onCheckedChange={(v) => patchDraft({ featured: v })} aria-label="Mis en avant" />
                  Mis en avant (page d&apos;accueil)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.isNew} onCheckedChange={(v) => patchDraft({ isNew: v })} aria-label="Nouveauté" />
                  Nouveauté
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.bestSeller} onCheckedChange={(v) => patchDraft({ bestSeller: v })} aria-label="Meilleure vente" />
                  Meilleure vente
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.active} onCheckedChange={(v) => patchDraft({ active: v })} aria-label="Produit actif" />
                  Actif (visible en boutique)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.demo} onCheckedChange={(v) => patchDraft({ demo: v })} aria-label="Données de démonstration" />
                  Données de démo
                </label>
              </div>
            </section>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={handleSaveProduct} disabled={saving}>
              {saving ? 'Enregistrement…' : editing ? 'Enregistrer les modifications' : 'Créer le produit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation d'archivage produit */}
      <AlertDialog open={archiveTarget !== null} onOpenChange={(open) => { if (!open) setArchiveTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archiver ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {archiveTarget?.name} » sera masqué de la boutique mais conservé dans l&apos;historique des commandes.
              Vous pourrez le réactiver à tout moment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchive}>Archiver</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* --------------------------- DIALOGUE CATÉGORIE --------------------------- */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCat ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</DialogTitle>
            <DialogDescription>Les catégories organisent le menu et le catalogue du site.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Nom *">
              <Input
                value={catDraft.name}
                onChange={(e) => setCatDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="Ex : Bijoux gravés"
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={2}
                value={catDraft.description}
                onChange={(e) => setCatDraft((d) => ({ ...d, description: e.target.value }))}
                placeholder="Une courte description affichée en haut de la catégorie"
              />
            </Field>
            <Field label="Image">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={catDraft.image}
                  onChange={(e) => setCatDraft((d) => ({ ...d, image: e.target.value }))}
                  placeholder="URL de l'image (ou importer)"
                  aria-label="URL de l'image de catégorie"
                />
                <Button type="button" variant="outline" onClick={() => catFileInputRef.current?.click()} disabled={catUploading}>
                  {catUploading ? 'Import…' : 'Importer'}
                </Button>
                <input ref={catFileInputRef} type="file" accept="image/*" className="hidden" onChange={handleCatFile} aria-label="Importer une image de catégorie" />
              </div>
              {catDraft.image ? (
                <div className="mt-2 flex items-center gap-2">
                  <img src={catDraft.image} alt="Aperçu de l'image de catégorie" className="h-14 w-14 rounded-md border object-cover" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Retirer l'image de la catégorie"
                    onClick={() => setCatDraft((d) => ({ ...d, image: '' }))}
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              ) : null}
            </Field>
            <div className="flex items-end gap-6">
              <Field label="Ordre d'affichage">
                <Input
                  type="number"
                  className="w-28"
                  value={catDraft.order}
                  onChange={(e) => setCatDraft((d) => ({ ...d, order: e.target.value }))}
                />
              </Field>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <Switch
                  checked={catDraft.active}
                  onCheckedChange={(v) => setCatDraft((d) => ({ ...d, active: v }))}
                  aria-label="Catégorie active"
                />
                Active
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialogOpen(false)} disabled={catSaving}>
              Annuler
            </Button>
            <Button onClick={handleSaveCategory} disabled={catSaving}>
              {catSaving ? 'Enregistrement…' : editingCat ? 'Enregistrer' : 'Créer la catégorie'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation de suppression catégorie */}
      <AlertDialog open={catDeleteTarget !== null} onOpenChange={(open) => { if (!open) setCatDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette catégorie ?</AlertDialogTitle>
            <AlertDialogDescription>
              La suppression échouera si des produits sont encore rattachés à « {catDeleteTarget?.name} ».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCategory}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  )
}
