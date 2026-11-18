'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Banknote,
  Clock,
  ExternalLink,
  Gem,
  Hammer,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageSquareQuote,
  MessageSquareText,
  Package,
  Settings,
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
import { formatXOF } from '@/lib/format'
import { Link } from '@/lib/router'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AdminLogin } from '@/components/admin/admin-login'
import { AdminProducts } from '@/components/admin/admin-products'
import { AdminOrders } from '@/components/admin/admin-orders'
import { AdminRequests } from '@/components/admin/admin-requests'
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
}

type TabKey =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'requests'
  | 'shipping'
  | 'promos'
  | 'reviews'
  | 'newsletter'
  | 'settings'

const NAV_ITEMS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { key: 'products', label: 'Produits', icon: Package },
  { key: 'categories', label: 'Catégories', icon: Tags },
  { key: 'orders', label: 'Commandes', icon: ShoppingCart },
  { key: 'requests', label: 'Devis sur mesure', icon: MessageSquareQuote },
  { key: 'shipping', label: 'Livraison', icon: Truck },
  { key: 'promos', label: 'Codes promo', icon: TicketPercent },
  { key: 'reviews', label: 'Avis & Témoignages', icon: MessageSquareText },
  { key: 'newsletter', label: 'Newsletter', icon: Mail },
  { key: 'settings', label: 'Réglages', icon: Settings },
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
          <Link
            to="/"
            ariaLabel="Retour à la boutique"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-ivory/30 px-3 text-sm font-medium text-ivory transition-colors hover:bg-ivory/10"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Retour à la boutique</span>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            aria-label="Déconnexion"
            className="border-ivory/30 bg-transparent text-ivory hover:bg-ivory/10 hover:text-ivory"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Navigation latérale (desktop) */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r bg-card md:block">
          <nav aria-label="Navigation de l'administration" className="h-full overflow-y-auto p-3 custom-scrollbar">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const badge = badgeFor(item.key)
                const isActive = tab === item.key
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => setTab(item.key)}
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
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const badge = badgeFor(item.key)
              const isActive = tab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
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
            {tab === 'dashboard' && <Dashboard stats={stats} />}
            {tab === 'products' && (
              <div>
                <PageHeader
                  title="Produits"
                  description="Créez et gérez les créations de la boutique : prix, stocks, variantes et options de personnalisation."
                />
                <AdminProducts key="products" initialTab="products" onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {tab === 'categories' && (
              <div>
                <PageHeader
                  title="Catégories"
                  description="Organisez le catalogue en catégories affichées dans le menu du site."
                />
                <AdminProducts key="categories" initialTab="categories" onUnauthorized={handleUnauthorized} />
              </div>
            )}
            {tab === 'orders' && (
              <div>
                <PageHeader
                  title="Commandes"
                  description="Suivez et faites progresser chaque commande, de la réception à la livraison."
                />
                <AdminOrders onUnauthorized={handleUnauthorized} onChanged={loadStats} />
              </div>
            )}
            {tab === 'requests' && (
              <div>
                <PageHeader
                  title="Devis sur mesure"
                  description="Projets de création sur mesure envoyés par les clients depuis la page « Créons ensemble »."
                />
                <AdminRequests onUnauthorized={handleUnauthorized} onChanged={loadStats} />
              </div>
            )}
            {tab === 'shipping' && <AdminShipping onUnauthorized={handleUnauthorized} />}
            {tab === 'promos' && <AdminPromos onUnauthorized={handleUnauthorized} />}
            {tab === 'reviews' && <AdminReviews onUnauthorized={handleUnauthorized} />}
            {tab === 'newsletter' && <AdminNewsletter onUnauthorized={handleUnauthorized} />}
            {tab === 'settings' && (
              <div>
                <PageHeader
                  title="Réglages"
                  description="Informations de contact, paiements, livraison offerte et sécurité de l'espace d'administration."
                />
                <AdminSettings onUnauthorized={handleUnauthorized} />
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
