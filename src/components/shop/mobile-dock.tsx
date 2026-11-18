'use client'

import { Link, useHashRoute } from '@/lib/router'
import { Home, LayoutGrid, PackageSearch, User, type LucideIcon } from 'lucide-react'

type DockItem = {
  to: string
  label: string
  ariaLabel: string
  icon: LucideIcon
  match: (path: string) => boolean
}

const DOCK_ITEMS: DockItem[] = [
  {
    to: '/',
    label: 'Accueil',
    ariaLabel: 'Accueil',
    icon: Home,
    match: (p) => p === '/' || p === '',
  },
  {
    to: '/catalogue',
    label: 'Catalogue',
    ariaLabel: 'Catalogue',
    icon: LayoutGrid,
    match: (p) => p.startsWith('/catalogue') || p.startsWith('/categorie'),
  },
  {
    to: '/suivi',
    label: 'Suivi',
    ariaLabel: 'Suivre ma commande',
    icon: PackageSearch,
    match: (p) => p.startsWith('/suivi'),
  },
  {
    to: '/compte',
    label: 'Compte',
    ariaLabel: 'Mon compte',
    icon: User,
    match: (p) => p.startsWith('/compte'),
  },
]

/** Dock de navigation mobile : accès rapide aux 4 destinations principales. */
export function MobileDock() {
  const route = useHashRoute()
  if (!route.ready) return null

  return (
    <nav
      aria-label="Navigation mobile"
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2">
        {DOCK_ITEMS.map((item) => {
          const active = item.match(route.path)
          const Icon = item.icon
          return (
            <li key={item.to} className="flex flex-1">
              <Link
                to={item.to}
                ariaLabel={`${item.ariaLabel}${active ? ' (page actuelle)' : ''}`}
                aria-current={active ? 'page' : undefined}
                className="group flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 px-1 pt-1.5"
              >
                <span
                  className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-accent' : 'bg-transparent group-hover:bg-secondary'
                  }`}
                >
                  <Icon
                    strokeWidth={active ? 2.4 : 1.8}
                    className={`h-5 w-5 transition-colors duration-200 ${
                      active ? 'dock-icon-active text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    }`}
                  />
                  {active && (
                    <span
                      aria-hidden
                      className="absolute -bottom-[3px] h-1 w-1 rounded-full bg-primary"
                    />
                  )}
                </span>
                <span
                  className={`text-[10px] font-semibold leading-none transition-colors duration-200 ${
                    active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
