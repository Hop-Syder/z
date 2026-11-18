'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Banknote,
  Bell,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Gem,
  Hammer,
  House,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageSquareQuote,
  MessageSquareText,
  Package,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  ShoppingBag,
  Sparkles,
  Tags,
  TicketPercent,
  Truck,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { api, ApiError } from '@/lib/api'
import { formatXOF, formatDateTime } from '@/lib/format'
import { Link } from '@/lib/router'
import { can, roleLabel } from '@/lib/admin-permissions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { AdminLogin } from '@/components/admin/admin-login'
import { AdminProducts } from '@/components/admin/admin-products'
import { AdminOrders } from '@/components/admin/admin-orders'
import { AdminRequests } from '@/components/admin/admin-requests'
import { AdminClients } from '@/components/admin/admin-clients'
import { AdminMedia } from '@/components/admin/admin-media'
import { AdminPages } from '@/components/admin/admin-pages'
import { AdminHome } from '@/components/admin/admin-home'
import { AdminPayments } from '@/components/admin/admin-payments'
import { AdminUsers } from '@/components/admin/admin-users'
import { AdminAudit } from '@/components/admin/admin-audit'
import {
  AdminShipping,
  AdminPromos,
  AdminReviews,
  AdminNewsletter,
  AdminSettings,
} from '@/components/admin/admin-settings'

/* --------------------------------- Types --------------------------------- */

type AdminStats = {
  revenue: number
  orderCount: number
  avgBasket: number
  customerCount: number
  pendingRequests: number
  subscriberCount: number
  activePromos: number
  statusCounts: Record<string, number>
  cancelRate: number
  inProduction: number
  awaitingPayment: number
  productCount: number
  topProducts: { name: string; qty: number; revenue: number; customized: number }[]
  topCustomized: { name: string; qty: number; revenue: number; customized: number }[]
  evolution: { month: string; orders: number; revenue: number }[]
  geo: { place: string; count: number }[]
  role?: string
  username?: string
  lowStock?: { id: string; name: string; stock: number }[]
  recentCustomers?: { id: string; name: string; email: string; createdAt: string }[]
  latestOrders?: { number: string; customerName: string; total: number; status: string; createdAt: string }[]
}

type TabKey =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'clients'
  | 'requests'
  | 'shipping'
  | 'promos'
  | 'reviews'
  | 'newsletter'
  | 'media'
  | 'pages'
  | 'home'
  | 'payments'
  | 'users'
  | 'audit'
  | 'settings'

const NAV_ITEMS: { key: TabKey; label: string; icon: LucideIcon; section: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, section: 'dashboard' },
  { key: 'products', label: 'Produits', icon: Package, section: 'products' },
  { key: 'categories', label: 'Catégories', icon: Tags, section: 'categories' },
  { key: 'orders', label: 'Commandes', icon: ShoppingCart, section: 'orders' },
  { key: 'clients', label: 'Clients', icon: Users, section: 'clients' },
  { key: 'requests', label: 'Devis sur mesure', icon: MessageSquareQuote, section: 'requests' },
  { key: 'media', label: 'Médiathèque', icon: ImageIcon, section: 'media' },
  { key: 'pages', label: 'Pages', icon: FileText, section: 'pages' },
  { key: 'home', label: "Page d'accueil", icon: House, section: 'home' },
  { key: 'promos', label: 'Codes promo', icon: TicketPercent, section: 'promos' },
  { key: 'reviews', label: 'Avis & Témoignages', icon: MessageSquareText, section: 'reviews' },
  { key: 'newsletter', label: 'Newsletter', icon: Mail, section: 'newsletter' },
  { key: 'shipping', label: 'Livraison', icon: Truck, section: 'settings' },
  { key: 'payments', label: 'Paiements', icon: CreditCard, section: 'payments' },
  { key: 'audit', label: "Journal d'audit", icon: ScrollText, section: 'audit' },
  { key: 'users', label: 'Administrateurs', icon: ShieldCheck, section: 'users' },
  { key: 'settings', label: 'Réglages', icon: Settings, section: 'settings' },
]

const ORANGE = '#EA580C'
const GOLD = '#C9A227'

/* --------------------------------- Helpers --------------------------------- */

function compactXOF(v: number): string {
  const n = Number(v) || 0
  if (Math.abs(n) >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')} M`
  if (Math.abs(n) >= 1000) return `${Math.round(n / 1000)} k`
  return String(Math.round(n))
}

function KpiCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon: ReactNode }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          {icon}
        </span>
      </div>
      <p className="mt-2 font-display text-xl font-bold sm:text-2xl">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4">
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  )
}

function EvolutionTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { dataKey?: string | number; value?: number | string }[]
  label?: string | number
}) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-semibold capitalize">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="mt-0.5 text-muted-foreground">
          {p.dataKey === 'revenue' ? (
            <>
              Chiffre d&apos;affaires :{' '}
              <span className="font-semibold text-foreground">{formatXOF(Number(p.value || 0))}</span>
            </>
          ) : (
            <>
              Commandes : <span className="font-semibold text-foreground">{p.value}</span>
            </>
          )}
        </p>
      ))}
    </div>
  )
}

/* ------------------------ Recherche globale (barre) ------------------------ */

type SearchResults = {
  products: { id: string; name: string; slug: string; image: string; price: number }[]
  orders: { id: string; number: string; customerName: string; total: number; status: string }[]
  clients: { id: string; name: string; email: string }[]
}

const EMPTY_RESULTS: SearchResults = { products: [], orders: [], clients: [] }

function GlobalSearch({ onOpenTab }: { onOpenTab: (tab: TabKey) => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const query = q.trim()
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (query.length < 2) {
      // Réinitialisation asynchrone pour éviter un setState synchrone dans l'effet.
      const t = setTimeout(() => {
        setResults(EMPTY_RESULTS)
        setOpen(false)
      }, 0)
      return () => clearTimeout(t)
    }
    debounceRef.current = setTimeout(() => {
      api
        .get<SearchResults>(`/api/admin/search?q=${encodeURIComponent(query)}`)
        .then((d) => {
          setResults(d)
          setOpen(true)
          setActiveIndex(0)
        })
        .catch(() => undefined)
    }, 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [q])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const lines: { tab: TabKey; group: string; label: string; sub?: string }[] = [
    ...results.products.map((p) => ({ tab: 'products' as TabKey, group: 'Produit', label: p.name, sub: formatXOF(p.price) })),
    ...results.orders.map((o) => ({ tab: 'orders' as TabKey, group: 'Commande', label: `${o.number} — ${o.customerName}`, sub: formatXOF(o.total) })),
    ...results.clients.map((c) => ({ tab: 'clients' as TabKey, group: 'Client', label: c.name || c.email, sub: c.email })),
  ]

  function openAt(index: number) {
    const line = lines[index]
    if (!line) return
    onOpenTab(line.tab)
    setOpen(false)
    setQ('')
  }

  return (
    <div ref={boxRef} className="relative hidden md:block">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/50" aria-hidden />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => {
          if (lines.length > 0) setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActiveIndex((i) => Math.min(lines.length - 1, i + 1))
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActiveIndex((i) => Math.max(0, i - 1))
          }
          if (e.key === 'Enter' && open && lines[activeIndex]) {
            e.preventDefault()
            openAt(activeIndex)
          }
        }}
        placeholder="Rechercher un produit, une commande, un client…"
        aria-label="Recherche globale"
        className="w-72 border-ivory/30 bg-ivory/10 pl-9 text-ivory placeholder:text-ivory/50 lg:w-80"
      />
      {open && lines.length > 0 ? (
        <div
          role="listbox"
          aria-label="Résultats de recherche"
          className="absolute right-0 top-full z-50 mt-2 max-h-80 w-[22rem] overflow-y-auto rounded-lg border bg-popover p-1.5 shadow-lg custom-scrollbar lg:w-80"
        >
          {lines.map((line, i) => (
            <button
              key={`${line.group}-${line.label}-${i}`}
              type="button"
              role="option"
              aria-selected={i === activeIndex}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => openAt(i)}
              className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                i === activeIndex ? 'bg-accent text-accent-foreground' : 'text-foreground hover:bg-secondary'
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{line.label}</span>
                <span className="block text-xs text-muted-foreground">{line.group}</span>
              </span>
              {line.sub ? <span className="shrink-0 text-xs text-muted-foreground">{line.sub}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/* ---------------------- Notifications (cloche) ---------------------- */

function NotificationsBell({
  ordersPending,
  requestsPending,
  latestOrders,
  onOpenTab,
}: {
  ordersPending: number
  requestsPending: number
  latestOrders: { number: string; customerName: string; total: number; status: string; createdAt: string }[]
  onOpenTab: (tab: TabKey) => void
}) {
  const awaiting = latestOrders.filter((o) => o.status === 'recue' || o.status === 'paiement_attente' || o.status === 'attente_validation_client' || o.status === 'personnalisation_a_valider')
  const total = ordersPending + requestsPending

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Notifications : ${total} action(s) à traiter`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-ivory/30 text-ivory transition-colors hover:bg-ivory/10"
        >
          <Bell className="h-4 w-4" aria-hidden />
          {total > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
              {total > 99 ? '99+' : total}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3">
          <p className="font-display text-sm font-bold">Actions à traiter</p>
          <p className="text-xs text-muted-foreground">
            {ordersPending} commande(s) en cours · {requestsPending} demande(s) sur mesure
          </p>
        </div>
        <div className="max-h-72 overflow-y-auto custom-scrollbar">
          {awaiting.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">Aucune commande en attente d&apos;action.</p>
          ) : (
            <ul className="py-1">
              {awaiting.slice(0, 6).map((o) => (
                <li key={o.number}>
                  <button
                    type="button"
                    onClick={() => onOpenTab('orders')}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-secondary"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{o.number}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {o.customerName} · {formatDateTime(o.createdAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold">{formatXOF(o.total)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t px-4 py-2.5">
          <button
            type="button"
            onClick={() => onOpenTab(requestsPending > 0 ? 'requests' : 'orders')}
            className="text-xs font-medium text-primary hover:underline"
          >
            {requestsPending > 0
              ? `Traiter les ${requestsPending} demande(s) sur mesure →`
              : 'Voir toutes les commandes →'}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* -------------------------------- Dashboard -------------------------------- */

function Dashboard({ stats }: { stats: AdminStats }) {
  const kpis: { label: string; value: string; hint: string; icon: ReactNode }[] = [
    { label: "Chiffre d'affaires confirmé", value: formatXOF(stats.revenue), hint: 'Paiements confirmés, hors annulations', icon: <Banknote className="h-4 w-4" aria-hidden /> },
    { label: 'Commandes', value: String(stats.orderCount), hint: 'Toutes commandes confondues', icon: <ShoppingCart className="h-4 w-4" aria-hidden /> },
    { label: 'Panier moyen', value: formatXOF(stats.avgBasket), hint: 'Sur commandes confirmées', icon: <ShoppingBag className="h-4 w-4" aria-hidden /> },
    { label: 'Clients inscrits', value: String(stats.customerCount), hint: 'Comptes créés sur le site', icon: <Users className="h-4 w-4" aria-hidden /> },
    { label: 'En fabrication', value: String(stats.inProduction), hint: 'Préparation, fabrication, contrôle', icon: <Hammer className="h-4 w-4" aria-hidden /> },
    { label: 'En attente de paiement', value: String(stats.awaitingPayment), hint: 'Commandes à encaisser', icon: <Clock className="h-4 w-4" aria-hidden /> },
    { label: 'Demandes sur mesure', value: String(stats.pendingRequests), hint: 'À traiter dans Devis sur mesure', icon: <Sparkles className="h-4 w-4" aria-hidden /> },
    { label: "Taux d'annulation", value: `${stats.cancelRate} %`, hint: 'Part des commandes annulées', icon: <XCircle className="h-4 w-4" aria-hidden /> },
  ]

  const maxGeo = Math.max(1, ...stats.geo.map((g) => g.count))
  const lowStock = stats.lowStock || []
  const recentCustomers = stats.recentCustomers || []
  const latestOrders = stats.latestOrders || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de la boutique : ventes, fabrication et activités à traiter."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <KpiCard key={k.label} label={k.label} value={k.value} hint={k.hint} icon={k.icon} />
        ))}
      </div>

      {/* Évolution des ventes */}
      <section className="rounded-lg border bg-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Évolution des ventes (6 derniers mois)</h2>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: ORANGE }} aria-hidden /> Commandes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: GOLD }} aria-hidden /> Chiffre
              d&apos;affaires
            </span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={stats.evolution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9E0D2" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="#7A6A58" />
            <YAxis
              yAxisId="orders"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              fontSize={12}
              width={32}
              stroke="#7A6A58"
            />
            <YAxis
              yAxisId="revenue"
              orientation="right"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              width={44}
              tickFormatter={(v: number) => compactXOF(v)}
              stroke="#7A6A58"
            />
            <Tooltip content={<EvolutionTooltip />} cursor={{ fill: 'rgba(234, 88, 12, 0.08)' }} />
            <Bar yAxisId="orders" dataKey="orders" name="Commandes" fill={ORANGE} radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Bar
              yAxisId="revenue"
              dataKey="revenue"
              name="Chiffre d'affaires"
              fill={GOLD}
              radius={[4, 4, 0, 0]}
              maxBarSize={26}
            />
          </BarChart>
        </ResponsiveContainer>
      </section>

      {/* Géographie + top produits */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Répartition géographique</h2>
          {stats.geo.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune commande pour le moment.</p>
          ) : (
            <div className="space-y-3">
              {stats.geo.map((g) => (
                <div key={g.place}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{g.place}</span>
                    <span className="shrink-0 font-semibold">{g.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-secondary">
                    <div
                      className="h-1.5 rounded-full bg-primary/70"
                      style={{ width: `${(g.count / maxGeo) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border bg-card p-4 sm:p-5 lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-bold">Produits les plus vendus</h2>
          {stats.topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune vente enregistrée pour le moment.</p>
          ) : (
            <div className="overflow-x-auto custom-scrollbar">
              <Table className="min-w-[480px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-0">Produit</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Chiffre d&apos;affaires</TableHead>
                    <TableHead className="pr-0">Dont personnalisés</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.topProducts.map((p) => (
                    <TableRow key={p.name}>
                      <TableCell className="pl-0 font-medium">{p.name}</TableCell>
                      <TableCell className="text-sm">{p.qty}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm font-semibold">{formatXOF(p.revenue)}</TableCell>
                      <TableCell className="pr-0 text-sm text-muted-foreground">{p.customized}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      </div>

      {/* Produits les plus personnalisés */}
      <section className="rounded-lg border bg-card p-4 sm:p-5">
        <h2 className="mb-3 font-display text-lg font-bold">Produits les plus personnalisés</h2>
        {stats.topCustomized.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Aucune création personnalisée vendue pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <Table className="min-w-[480px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-0">Produit</TableHead>
                  <TableHead>Créations personnalisées</TableHead>
                  <TableHead>Quantité totale</TableHead>
                  <TableHead className="pr-0">Chiffre d&apos;affaires</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.topCustomized.map((p) => (
                  <TableRow key={p.name}>
                    <TableCell className="pl-0 font-medium">{p.name}</TableCell>
                    <TableCell className="text-sm font-semibold text-primary">{p.customized}</TableCell>
                    <TableCell className="text-sm">{p.qty}</TableCell>
                    <TableCell className="pr-0 whitespace-nowrap text-sm font-semibold">{formatXOF(p.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Activités récentes */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Stock faible */}
        <section className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Stock faible</h2>
          {lowStock.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Tous les stocks sont suffisants.</p>
          ) : (
            <ul className="space-y-2">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{p.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      p.stock === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.stock} en stock
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Derniers clients */}
        <section className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Derniers clients</h2>
          {recentCustomers.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Aucun client inscrit pour le moment.</p>
          ) : (
            <ul className="space-y-2">
              {recentCustomers.map((c) => (
                <li key={c.id} className="text-sm">
                  <span className="block truncate font-medium">{c.name || 'Client sans nom'}</span>
                  <span className="block truncate text-xs text-muted-foreground">{c.email}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Dernières commandes */}
        <section className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 font-display text-lg font-bold">Dernières commandes</h2>
          {latestOrders.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Aucune commande pour le moment.</p>
          ) : (
            <ul className="space-y-2">
              {latestOrders.map((o) => (
                <li key={o.number} className="text-sm">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{o.number}</span>
                    <span className="shrink-0 font-semibold">{formatXOF(o.total)}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {o.customerName} · {formatDateTime(o.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

/* -------------------------------- AdminView -------------------------------- */

export function AdminView() {
  const [authState, setAuthState] = useState<'loading' | 'ok' | 'denied'>('loading')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [tab, setTab] = useState<TabKey>('dashboard')

  const loadStats = useCallback(() => {
    api
      .get<AdminStats>('/api/admin/stats')
      .then((data) => {
        setStats(data)
        setAuthState('ok')
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          setStats(null)
          setAuthState('denied')
        } else if (err instanceof Error) {
          toast.error(err.message)
        }
      })
  }, [])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const handleUnauthorized = useCallback(() => {
    setStats(null)
    setAuthState('denied')
  }, [])

  function handleLogout() {
    api
      .post('/api/admin/logout')
      .catch(() => undefined)
      .finally(() => {
        setStats(null)
        setAuthState('denied')
        setTab('dashboard')
      })
  }

  if (authState === 'denied') {
    return <AdminLogin onSuccess={loadStats} />
  }

  if (authState === 'loading' || !stats) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary">
        <div className="flex flex-col items-center gap-3" role="status">
          <Loader2 className="h-9 w-9 animate-spin text-primary" aria-hidden />
          <p className="text-sm text-muted-foreground">Vérification de la session administrateur…</p>
        </div>
      </div>
    )
  }

  const role = stats.role || 'super_admin'
  const username = stats.username || 'admin'
  const visibleNav = NAV_ITEMS.filter((item) => can(role, item.section))

  // Garde-fou dérivé : si l'onglet courant n'est pas permis pour ce rôle, on affiche le tableau de bord.
  const currentNavItem = NAV_ITEMS.find((n) => n.key === tab)
  const effectiveTab: TabKey = currentNavItem && !can(role, currentNavItem.section) ? 'dashboard' : tab

  const ordersPending =
    (stats.statusCounts['recue'] || 0) +
    (stats.statusCounts['paiement_attente'] || 0) +
    (stats.statusCounts['paiement_confirme'] || 0)
  const requestsPending = stats.pendingRequests || 0

  function badgeFor(key: TabKey): number {
    if (key === 'orders') return ordersPending
    if (key === 'requests') return requestsPending
    return 0
  }

  function openTab(next: TabKey) {
    const item = NAV_ITEMS.find((n) => n.key === next)
    if (item && !can(role, item.section)) return
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="flex min-h-screen flex-col bg-secondary">
      {/* Barre supérieure */}
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 bg-noir px-4 text-ivory sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ivory/10 text-gold">
            <Gem className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold leading-tight">Alixco Luxe — Administration</p>
            <p className="hidden text-xs text-ivory/60 sm:block">Atelier artisanal · Paiements en FCFA</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <GlobalSearch onOpenTab={openTab} />
          <NotificationsBell
            ordersPending={ordersPending}
            requestsPending={requestsPending}
            latestOrders={stats.latestOrders || []}
            onOpenTab={openTab}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Menu du compte administrateur"
                className="inline-flex h-9 items-center gap-2 rounded-md border border-ivory/30 px-2.5 text-sm font-medium text-ivory transition-colors hover:bg-ivory/10"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold/80 text-xs font-bold uppercase text-noir">
                  {username.charAt(0)}
                </span>
                <span className="hidden max-w-[140px] truncate lg:inline">{username}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>
                <span className="block truncate">{username}</span>
                <Badge variant="outline" className="mt-1 bg-accent text-accent-foreground">
                  {roleLabel(role)}
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/" ariaLabel="Retour à la boutique" className="flex w-full cursor-pointer items-center gap-2">
                  <ExternalLink className="h-4 w-4" aria-hidden /> Retour à la boutique
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Déconnexion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Navigation latérale (desktop) */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r bg-card md:block">
          <nav aria-label="Navigation de l'administration" className="h-full overflow-y-auto p-3 custom-scrollbar">
            <ul className="flex flex-col gap-1">
              {visibleNav.map((item) => {
                const Icon = item.icon
                const badge = badgeFor(item.key)
                const isActive = effectiveTab === item.key
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => openTab(item.key)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-accent text-accent-foreground'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge > 0 ? (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                          {badge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Navigation mobile */}
          <nav
            aria-label="Navigation de l'administration"
            className="flex gap-1.5 overflow-x-auto border-b bg-card px-3 py-2 custom-scrollbar md:hidden"
          >
            {visibleNav.map((item) => {
              const Icon = item.icon
              const badge = badgeFor(item.key)
              const isActive = effectiveTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => openTab(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {badge > 0 ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                      {badge}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            {effectiveTab === 'dashboard' && <Dashboard stats={stats} />}
            {effectiveTab === 'products' && (
              <div>
                <PageHeader
                  title="Produits"
                  description="Créez et gérez les créations de la boutique : prix, stocks, variantes et options de personnalisation."
                />
                <AdminProducts key="products" initialTab="products" onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'categories' && (
              <div>
                <PageHeader
                  title="Catégories"
                  description="Organisez le catalogue en catégories affichées dans le menu du site."
                />
                <AdminProducts key="categories" initialTab="categories" onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'orders' && (
              <div>
                <PageHeader
                  title="Commandes"
                  description="Suivez et faites progresser chaque commande, de la réception à la livraison."
                />
                <AdminOrders onUnauthorized={handleUnauthorized} onChanged={loadStats} />
              </div>
            )}
            {effectiveTab === 'clients' && (
              <div>
                <PageHeader
                  title="Clients"
                  description="Comptes clients, historique de commandes et adresses de livraison."
                />
                <AdminClients onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'requests' && (
              <div>
                <PageHeader
                  title="Devis sur mesure"
                  description="Projets de création sur mesure envoyés par les clients depuis la page « Créons ensemble »."
                />
                <AdminRequests onUnauthorized={handleUnauthorized} onChanged={loadStats} />
              </div>
            )}
            {effectiveTab === 'media' && (
              <div>
                <PageHeader
                  title="Médiathèque"
                  description="Bibliothèque d'images partagée : produits, catégories, page d'accueil et contenus."
                />
                <AdminMedia onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'pages' && (
              <div>
                <PageHeader
                  title="Pages"
                  description="Pages de contenu du site : informations légales, FAQ, contact et pages personnalisées."
                />
                <AdminPages onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'home' && (
              <div>
                <PageHeader
                  title="Page d'accueil"
                  description="Contenu et sections affichées sur la page d'accueil de la boutique."
                />
                <AdminHome onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'shipping' && <AdminShipping onUnauthorized={handleUnauthorized} />}
            {effectiveTab === 'promos' && <AdminPromos onUnauthorized={handleUnauthorized} />}
            {effectiveTab === 'reviews' && <AdminReviews onUnauthorized={handleUnauthorized} />}
            {effectiveTab === 'newsletter' && <AdminNewsletter onUnauthorized={handleUnauthorized} />}
            {effectiveTab === 'payments' && (
              <div>
                <PageHeader
                  title="Paiements"
                  description="Moyens de paiement proposés aux clients et instructions associées."
                />
                <AdminPayments onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'audit' && (
              <div>
                <PageHeader
                  title="Journal d'audit"
                  description="Historique des actions sensibles réalisées dans l'espace d'administration."
                />
                <AdminAudit onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'users' && (
              <div>
                <PageHeader
                  title="Administrateurs"
                  description="Comptes de l'équipe et rôles associés. Réservé au super administrateur."
                />
                <AdminUsers onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {effectiveTab === 'settings' && (
              <div>
                <PageHeader
                  title="Réglages"
                  description="Informations de contact, paiements, livraison offerte et sécurité de l'espace d'administration."
                />
                <AdminSettings onUnauthorized={handleUnauthorized} role={role} />
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
