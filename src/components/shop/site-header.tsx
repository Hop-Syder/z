'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useHashRoute, Link as HashLink } from '@/lib/router'
import { useHydrated } from '@/lib/use-hydrated'
import { useCart, useFavorites } from '@/lib/store'
import { api } from '@/lib/api'
import { ShoppingBag, User, Search, Gem, Phone } from 'lucide-react'
import { LangToggle } from '@/components/shop/lang-toggle'
import { useI18n } from '@/lib/i18n'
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
  const { t } = useI18n()
  const [categories, setCategories] = useState<Category[]>([])
  const [settings, setSettings] = useState<HomeSettings | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.get<{ categories: Category[] }>('/api/categories').then((d) => setCategories(d.categories)).catch(() => {})
    api.get<{ settings: HomeSettings }>('/api/settings').then((d) => setSettings(d.settings)).catch(() => {})
  }, [])

  const count = hydrated ? cart.count() : 0
  const favCount = hydrated ? fav.favorites.length : 0
  const isActive = (prefix: string) => route.path.startsWith(prefix)

  const submitSearch = () => {
    const q = search.trim()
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
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{t('header.slogan')}</span>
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
              placeholder={t('search.placeholder')}
              aria-label={t('search.label')}
              className="h-10 w-full rounded-full border border-input bg-card pl-9 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-ring"
            />
          </div>
        </form>

        <nav className="ml-auto hidden items-center lg:flex" aria-label="Navigation principale">
          {navLink('/', t('nav.home'))}
          {/* Catalogue avec menu déroulant */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`px-3 py-2 text-sm font-medium transition-colors hover:text-primary ${
                isActive('/catalogue') || isActive('/categorie') ? 'text-primary' : 'text-foreground'
              }`}
            >
              {t('nav.catalogue')}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              <DropdownMenuLabel>{t('nav.ourCategories')}</DropdownMenuLabel>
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
          {navLink('/sur-mesure', t('nav.custom'))}
          {navLink('/suivi', t('nav.track'))}
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1 lg:ml-4">
          <LangToggle />
          {settings?.whatsappNumber && (
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Bonjour Alixco Luxe ! Je souhaite un renseignement.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-sm font-medium text-white transition hover:bg-emerald-700 sm:flex"
              aria-label={t('a11y.whatsapp')}
            >
              <Phone className="h-4 w-4" />
              WhatsApp
            </a>
          )}
          {/* Compte : desktop uniquement — sur mobile le dock gère cet accès */}
          <HashLink
            to="/compte"
            className="relative hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent md:flex"
            ariaLabel={t('a11y.account')}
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
            ariaLabel={t('a11y.cart', { count, s: count > 1 ? 's' : '' })}
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </HashLink>
        </div>
      </div>
    </header>
  )
}
