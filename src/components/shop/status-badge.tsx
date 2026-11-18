'use client'

import Image from 'next/image'
import { ORDER_STATUS } from '@/lib/constants'
import type { OrderStatus } from '@/lib/types'

export function StatusBadge({ status }: { status: string }) {
  const meta = ORDER_STATUS[status as OrderStatus]
  if (!meta) return <span className="rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs">{status}</span>
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
      {meta.label}
    </span>
  )
}

export function CustomizationSummary({
  variantSelections,
  optionAnswers,
  optionLabels,
  variantLabels,
  optionDisplay,
  variantDisplay,
  compact,
}: {
  variantSelections?: Record<string, string>
  optionAnswers?: Record<string, string>
  optionLabels?: Record<string, string>
  variantLabels?: Record<string, string>
  optionDisplay?: Record<string, string>
  variantDisplay?: Record<string, string>
  compact?: boolean
}) {
  const variants = Object.entries(variantSelections || {}).filter(([, v]) => v)
  const answers = Object.entries(optionAnswers || {}).filter(([, v]) => v)
  const isFile = (v: string) => v.startsWith('/uploads/')

  if (!variants.length && !answers.length) return null

  const labelOf = (labels: Record<string, string> | undefined, id: string) => labels?.[id] || id
  const valueOf = (display: Record<string, string> | undefined, id: string, raw: string) =>
    display?.[id] ?? raw

  return (
    <div className={`rounded-md border border-dashed border-border bg-secondary/60 p-3 ${compact ? 'text-xs' : 'text-sm'}`}>
      <p className="mb-1.5 font-semibold text-foreground">Personnalisation</p>
      <dl className="space-y-1">
        {variants.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="shrink-0 text-muted-foreground">{labelOf(variantLabels, k)} :</dt>
            <dd className="font-medium text-foreground">{valueOf(variantDisplay, k, v)}</dd>
          </div>
        ))}
        {answers.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="shrink-0 text-muted-foreground">{labelOf(optionLabels, k)} :</dt>
            <dd className="font-medium text-foreground break-all">
              {isFile(v) ? (
                <a href={v} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline hover:no-underline">
                  Fichier joint
                </a>
              ) : (
                valueOf(optionDisplay, k, v)
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
