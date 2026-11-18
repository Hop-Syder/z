'use client'

export function SectionTitle({
  overline,
  title,
  subtitle,
  align = 'center',
  light = false,
}: {
  overline?: string
  title: string
  subtitle?: string
  align?: 'center' | 'left'
  light?: boolean
}) {
  return (
    <div className={`mb-8 ${align === 'center' ? 'text-center mx-auto max-w-2xl' : 'text-left'}`}>
      {overline && (
        <p className={`mb-2 text-xs font-semibold uppercase tracking-[0.2em] ${light ? 'text-amber-400' : 'text-primary'}`}>
          {overline}
        </p>
      )}
      <h2 className={`font-display text-2xl font-bold sm:text-3xl lg:text-4xl ${light ? 'text-ivory' : 'text-foreground'}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-3 text-sm sm:text-base leading-relaxed ${light ? 'text-stone-300' : 'text-muted-foreground'}`}>
          {subtitle}
        </p>
      )}
      <div className={`mt-4 h-0.5 w-16 bg-gold ${align === 'center' ? 'mx-auto' : ''}`} />
    </div>
  )
}
