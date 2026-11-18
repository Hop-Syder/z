'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useHashRoute, Link as HashLink } from '@/lib/router'
import { useHydrated } from '@/lib/use-hydrated'
import { useCart, useFavorites } from '@/lib/store'
import { api } from '@/lib/api'
import { ShoppingBag, User, Search, Menu, Gem, Phone } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { Category, SettingsDTO } from '@/lib/types'

type HomeSettings = Pick<SettingsDTO, 'facebookUrl' | 'instagramUrl' | 'whatsappNumber' | 'announcement'>

export function SiteHeader() {
  const route = useHashRoute()
  const cart = useCart()
  const fav = useFavorites()
  const hydrated = useHydrated()
  const [categories, setCategories] = useState<Category[]>([])
  const [settings, setSettings] = useState<HomeSettings | null>(null)
  const [search, setSearch] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    api.get<{ categories: Category[] }>('/api/categories').then((d) => setCategories(d.categories)).catch(() => {})
    api.get<{ settings: HomeSettings }>('/api/settings').then((d) => setSettings(d.settings)).catch(() => {})
  }, [])

  const count = hydrated ? cart.count() : 0
  const favCount = hydrated ? fav.favorites.length : 0
  const isActive = (prefix: string) => route.path.startsWith(prefix)

  const submitSearch = () => {
    const q = search.trim()
    setMobileOpen(false)
    window.location.hash = q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue'
  }

  const navLink = (to: string, label: string) => (
    <HashLink
      to={to}
      className={`px-3 py-2 text-sm font-medium transition-colors hover:text-primary ${
        isActive(to) ? 'text-primary' : 'text-foreground'
      }`}
    >
      {label}
    </HashLink>
  )

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      {settings?.announcement && (
        <div className="bg-noir px-4 py-1.5 text-center text-xs text-amber-100/90">
          {settings.announcement}
        </div>
      )}
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4">
        {/* Logo */}
        <HashLink to="/" className="flex shrink-0 items-center gap-2" ariaLabel="Alixco Luxe — Accueil">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-noir">
            <Gem className="h-5 w-5 text-amber-400" />
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="font-display text-lg font-bold tracking-tight">Alixco <span className="text-primary">Luxe</span></span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Votre imagination, notre savoir-faire</span>
          </span>
        </HashLink>

        {/* Recherche desktop */}
        <form
          className="ml-4 hidden flex-1 items-center md:flex"
          role="search"
          onSubmit={(e) => { e.preventDefault(); submitSearch() }}
        >
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit…"
              aria-label="Rechercher un produit"
              className="h-10 w-full rounded-full border border-input bg-card pl-9 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-ring"
            />
          </div>
        </form>

        <nav className="ml-auto hidden items-center lg:flex" aria-label="Navigation principale">
          {navLink('/', 'Accueil')}
          {/* Catalogue avec menu déroulant */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`px-3 py-2 text-sm font-medium transition-colors hover:text-primary ${
                isActive('/catalogue') || isActive('/categorie') ? 'text-primary' : 'text-foreground'
              }`}
            >
              Catalogue
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              <DropdownMenuLabel>Nos catégories</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {categories.map((c) => (
                <DropdownMenuItem key={c.id} asChild>
                  <Link href={`#/categorie/${c.slug}`} className="flex w-full cursor-pointer items-center gap-2">
                    {c.image && (
                      <span className="relative h-8 w-8 overflow-hidden rounded">
                        <Image src={c.image} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                    )}
                    <span className="flex-1">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.productCount}</span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {navLink('/sur-mesure', 'Sur mesure')}
          {navLink('/suivi', 'Suivre ma commande')}
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1 lg:ml-4">
          {settings?.whatsappNumber && (
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Bonjour Alixco Luxe ! Je souhaite un renseignement.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-sm font-medium text-white transition hover:bg-emerald-700 sm:flex"
              aria-label="Nous contacter sur WhatsApp"
            >
              <Phone className="h-4 w-4" />
              WhatsApp
            </a>
          )}
          <HashLink
            to="/compte"
            className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent"
            ariaLabel="Mon compte et mes favoris"
          >
            <User className="h-5 w-5" />
            {favCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-noir">
                {favCount}
              </span>
            )}
          </HashLink>
          <HashLink
            to="/panier"
            className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent"
            ariaLabel={`Panier (${count} article${count > 1 ? 's' : ''})`}
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </HashLink>

          {/* Menu mobile */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent lg:hidden"
                aria-label="Ouvrir le menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetTitle className="font-display text-xl">Alixco Luxe</SheetTitle>
              <div className="mt-4 flex flex-col gap-1">
                <form onSubmit={(e) => { e.preventDefault(); submitSearch() }} className="mb-2" role="search">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rechercher…"
                      aria-label="Rechercher un produit"
                      className="h-10 w-full rounded-full border border-input bg-card pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </form>
                {[
                  { to: '/', label: 'Accueil' },
                  { to: '/catalogue', label: 'Tout le catalogue' },
                  { to: '/sur-mesure', label: 'Créons ensemble votre idée' },
                  { to: '/suivi', label: 'Suivre ma commande' },
                  { to: '/compte', label: 'Mon compte' },
                  { to: '/info/faq', label: 'FAQ' },
                  { to: '/info/a-propos', label: 'À propos' },
                  { to: '/info/contact', label: 'Contact' },
                ].map((item) => (
                  <a
                    key={item.to}
                    href={`#${item.to}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent"
                  >
                    {item.label}
                  </a>
                ))}
                <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Catégories</p>
                {categories.map((c) => (
                  <a
                    key={c.id}
                    href={`#/categorie/${c.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-accent"
                  >
                    {c.image && (
                      <span className="relative h-8 w-8 overflow-hidden rounded">
                        <Image src={c.image} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                    )}
                    {c.name}
                  </a>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
