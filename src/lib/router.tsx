'use client'

import { useSyncExternalStore, useMemo } from 'react'

export type RouteInfo = {
  path: string // ex: "/produit/bracelet-cuir-grave"
  segments: string[]
  query: URLSearchParams
  ready: boolean
}

function parseHash(hash: string): RouteInfo {
  const raw = hash.replace(/^#/, '') || '/'
  const [pathPart, queryPart] = raw.split('?')
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  return {
    path,
    segments: path.split('/').filter(Boolean),
    query: new URLSearchParams(queryPart || ''),
    ready: true,
  }
}

function subscribeHash(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export function useHashRoute(): RouteInfo & { navigate: (to: string) => void } {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => ''
  )

  return useMemo(() => {
    const route = parseHash(hash)
    return { ...route, navigate: (to: string) => { window.location.hash = to } }
  }, [hash])
}

/** Lien compatible routeur hash. */
export function Link({
  to,
  children,
  className,
  onClick,
  ariaLabel,
}: {
  to: string
  children: React.ReactNode
  className?: string
  onClick?: () => void
  ariaLabel?: string
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.preventDefault()
        onClick?.()
        window.location.hash = to
      }}
    >
      {children}
    </a>
  )
}
