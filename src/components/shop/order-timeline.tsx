'use client'

import { STATUS_ORDER, ORDER_STATUS } from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import type { OrderEventDTO } from '@/lib/types'
import {
  ClipboardList, Clock, CheckCircle2, PenTool, UserCheck, PackageOpen,
  Hammer, SearchCheck, PackageCheck, Truck, Navigation, PartyPopper, XCircle,
  type LucideIcon,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  ClipboardList, Clock, CheckCircle2, PenTool, UserCheck, PackageOpen,
  Hammer, SearchCheck, PackageCheck, Truck, Navigation, PartyPopper, XCircle,
}

/** Chronologie visuelle du suivi de commande (client et admin). */
export function OrderTimeline({ events, currentStatus }: { events: OrderEventDTO[]; currentStatus: string }) {
  const currentIndex = STATUS_ORDER.indexOf(currentStatus as never)
  const cancelled = currentStatus === 'annulee'
  // Statuts passés effectivement atteints selon les événements reçus
  const reachedStatuses = new Set(events.map((e) => e.status))

  return (
    <ol className="relative space-y-0" aria-label="Chronologie de la commande">
      {STATUS_ORDER.map((status, idx) => {
        const meta = ORDER_STATUS[status]
        const Icon = ICONS[meta.icon] || ClipboardList
        const event = events.find((e) => e.status === status)
        const done = reachedStatuses.has(status) || (idx <= currentIndex && !cancelled)
        const isCurrent = status === currentStatus
        const isLast = idx === STATUS_ORDER.length - 1

        return (
          <li key={status} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span
                aria-hidden
                className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 ${done ? 'bg-primary/50' : 'bg-border'}`}
              />
            )}
            <span
              className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                isCurrent
                  ? 'border-primary bg-primary text-white shadow-md'
                  : done
                    ? 'border-primary/60 bg-primary/10 text-primary'
                    : 'border-border bg-muted text-muted-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <p className={`font-semibold ${isCurrent ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {meta.label}
                </p>
                {event && (
                  <time className="text-xs text-muted-foreground">{formatDateTime(event.createdAt)}</time>
                )}
              </div>
              <p className={`mt-0.5 text-sm ${event ? 'text-muted-foreground' : 'text-muted-foreground/60'}`}>
                {event?.message || meta.description}
              </p>
              {isCurrent && !cancelled && (
                <p className="mt-1 inline-flex rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                  Statut actuel
                </p>
              )}
            </div>
          </li>
        )
      })}
      {cancelled && (
        <li className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <XCircle className="h-5 w-5" />
          Cette commande a été annulée{events.length ? ` — ${events[events.length - 1].message}` : ''}.
        </li>
      )}
    </ol>
  )
}
