'use client'

import { Link, useHashRoute } from '@/lib/router'
import { Home, LayoutGrid, PackageSearch, User, type LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { useI18n } from '@/lib/i18n'

type DockItem = {
  to: string
  labelKey: string
  ariaKey?: string
  icon: LucideIcon
  match: (path: string) => boolean
}

const DOCK_ITEMS: DockItem[] = [
  {
    to: '/',
    labelKey: 'dock.home',
    icon: Home,
    match: (p) => p === '/' || p === '',
  },
  {
    to: '/catalogue',
    labelKey: 'dock.catalogue',
    icon: LayoutGrid,
    match: (p) => p.startsWith('/catalogue') || p.startsWith('/categorie'),
  },
  {
    to: '/suivi',
    labelKey: 'dock.track',
    ariaKey: 'dock.aria.track',
    icon: PackageSearch,
    match: (p) => p.startsWith('/suivi'),
  },
  {
    to: '/compte',
    labelKey: 'dock.account',
    ariaKey: 'dock.aria.account',
    icon: User,
    match: (p) => p.startsWith('/compte'),
  },
]

/**
 * Dock de navigation mobile (style icônes animées) : les 4 destinations
 * principales avec une pastille animée qui glisse d'un onglet à l'autre
 * et une animation élastique de l'icône lors de l'activation.
 */
export function MobileDock() {
  const route = useHashRoute()
  const { t } = useI18n()
  if (!route.ready) return null

  return (
    <nav
      aria-label={t('dock.label')}
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2">
        {DOCK_ITEMS.map((item) => {
          const active = item.match(route.path)
          const Icon = item.icon
          const label = t(item.labelKey)
          const ariaLabel = active
            ? t('dock.current', { label: t(item.ariaKey || item.labelKey) })
            : t(item.ariaKey || item.labelKey)
          return (
            <li key={item.to} className="flex flex-1">
              <Link
                to={item.to}
                ariaLabel={ariaLabel}
                aria-current={active ? 'page' : undefined}
                className="group flex min-h-[3.75rem] w-full flex-col items-center justify-center gap-0.5 px-1 pt-1.5"
              >
                <span className="relative flex h-8 w-14 items-center justify-center">
                  {active && (
                    <motion.span
                      layoutId="dock-pill"
                      aria-hidden
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-accent"
                    />
                  )}
                  <motion.span
                    aria-hidden
                    key={active ? 'active' : 'idle'}
                    initial={active ? { scale: 0.55, rotate: -14, y: 3 } : false}
                    animate={{ scale: 1, rotate: 0, y: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 16 }}
                    className="relative"
                  >
                    <Icon
                      strokeWidth={active ? 2.4 : 1.8}
                      className={`h-5 w-5 transition-colors duration-200 ${
                        active ? 'dock-icon-active text-primary' : 'text-muted-foreground group-hover:text-foreground'
                      }`}
                    />
                  </motion.span>
                  {active && (
                    <motion.span
                      layoutId="dock-dot"
                      aria-hidden
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute -bottom-[3px] h-1 w-1 rounded-full bg-primary"
                    />
                  )}
                </span>
                <span
                  className={`text-[10px] font-semibold leading-none transition-colors duration-200 ${
                    active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                  }`}
                >
                  {label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
