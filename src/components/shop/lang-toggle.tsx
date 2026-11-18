'use client'

import { LANGS, useI18n } from '@/lib/i18n'
import { Languages } from 'lucide-react'

/**
 * Sélecteur de langue FR / EN compact, utilisable dans le header du site.
 * Le choix est mémorisé localement pour la visiteuse.
 */
export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useI18n()

  return (
    <div
      role="group"
      aria-label={LANGS.find((l) => l.id === lang)?.long}
      className={`inline-flex items-center rounded-full border p-0.5 ${
        dark ? 'border-stone-600 bg-stone-800/80' : 'border-input bg-card'
      }`}
    >
      <Languages
        className={`mx-1 h-3.5 w-3.5 shrink-0 ${dark ? 'text-stone-400' : 'text-muted-foreground'}`}
        aria-hidden
      />
      {LANGS.map((l) => {
        const active = lang === l.id
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => setLang(l.id)}
            aria-pressed={active}
            aria-label={l.long}
            className={`flex h-7 min-w-9 items-center justify-center rounded-full px-2 text-xs font-bold transition-colors ${
              active
                ? 'bg-primary text-primary-foreground'
                : dark
                  ? 'text-stone-300 hover:text-ivory'
                  : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
