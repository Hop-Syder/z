'use client'

import { Link as HashLink } from '@/lib/router'
import { Button } from '@/components/ui/button'
import type { LucideIcon } from 'lucide-react'

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
}: {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card px-6 py-14 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent">
        <Icon className="h-7 w-7 text-primary" />
      </span>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {actionLabel && actionTo && (
        <Button asChild className="mt-5">
          <HashLink to={actionTo}>{actionLabel}</HashLink>
        </Button>
      )}
    </div>
  )
}
