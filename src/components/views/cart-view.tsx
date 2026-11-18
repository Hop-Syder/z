'use client'

import Image from 'next/image'
import { toast } from 'sonner'
import { Link } from '@/lib/router'
import { useCart } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import { formatXOF } from '@/lib/format'
import { CustomizationSummary } from '@/components/shop/status-badge'
import { EmptyState } from '@/components/shop/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  PenTool,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'

export function CartView() {
  const hydrated = useHydrated()
  const items = useCart((s) => s.items)
  const remove = useCart((s) => s.remove)
  const setQuantity = useCart((s) => s.setQuantity)
  const clear = useCart((s) => s.clear)

  const articlesSubtotal = items.reduce((acc, i) => acc + i.basePrice * i.quantity, 0)
  const customizationTotal = items.reduce(
    (acc, i) => acc + i.customizationUnitPrice * i.quantity,
    0
  )
  const estimatedTotal = articlesSubtotal + customizationTotal

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Skeleton className="h-9 w-56" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          title="Votre panier est vide"
          description="Explorez nos créations artisanales, personnalisez la vôtre et revenez ici pour commander."
          actionLabel="Découvrir nos créations"
          actionTo="/catalogue"
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Votre panier</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length === 1
              ? '1 création vous attend.'
              : `${items.length} créations vous attendent.`}{' '}
            Ajustez les quantités avant de commander.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11 text-muted-foreground"
          onClick={() => {
            clear()
            toast.info('Panier vidé.')
          }}
        >
          Vider le panier
        </Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        {/* Liste des articles */}
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.key}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <Link
                    to={`/produit/${item.slug}`}
                    className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-md border bg-secondary sm:h-24 sm:w-24"
                    ariaLabel={`Voir la création ${item.name}`}
                  >
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={`Photo de ${item.name}`}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : null}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/produit/${item.slug}`}
                          className="font-semibold hover:text-primary hover:underline"
                        >
                          {item.name}
                        </Link>
                        {item.color ? (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Couleur : {item.color}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          remove(item.key)
                          toast.info(`${item.name} a été retiré du panier.`)
                        }}
                        aria-label={`Retirer ${item.name} du panier`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    {Object.keys(item.variantSelections || {}).length ||
                    Object.keys(item.optionAnswers || {}).length ? (
                      <div className="mt-2">
                        <CustomizationSummary
                          compact
                          variantSelections={item.variantSelections}
                          optionAnswers={item.optionAnswers}
                          optionLabels={item.optionLabels}
                          variantLabels={item.variantLabels}
                          optionDisplay={item.optionDisplay}
                          variantDisplay={item.variantDisplay}
                        />
                      </div>
                    ) : null}

                    {item.note ? (
                      <p className="mt-2 rounded-md border border-dashed bg-secondary/60 p-2 text-xs text-muted-foreground">
                        Votre note : {item.note}
                      </p>
                    ) : null}

                    <div className="mt-3 space-y-1 text-sm">
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
                        <span className="text-muted-foreground">
                          Prix de base {formatXOF(item.basePrice)} × {item.quantity}
                        </span>
                        <span>{formatXOF(item.basePrice * item.quantity)}</span>
                      </div>
                      {item.customizationUnitPrice > 0 ? (
                        <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
                          <span className="text-muted-foreground">
                            Personnalisation {formatXOF(item.customizationUnitPrice)} ×{' '}
                            {item.quantity}
                          </span>
                          <span>{formatXOF(item.customizationUnitPrice * item.quantity)}</span>
                        </div>
                      ) : null}
                      <div className="flex justify-between gap-2 font-semibold">
                        <span>Sous-total ligne</span>
                        <span>
                          {formatXOF((item.basePrice + item.customizationUnitPrice) * item.quantity)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div
                        className="flex items-center gap-1.5"
                        role="group"
                        aria-label={`Quantité pour ${item.name}`}
                      >
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label="Diminuer la quantité"
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={99}
                          className="h-9 w-14 text-center"
                          value={item.quantity}
                          onChange={(e) => {
                            const v = Number(e.target.value)
                            if (Number.isFinite(v) && v > 0) setQuantity(item.key, v)
                          }}
                          aria-label="Quantité"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          aria-label="Augmenter la quantité"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>

                      <Link
                        to={`/produit/${item.slug}`}
                        onClick={() =>
                          toast.info(
                            "Ajustez vos options puis réajoutez ; retirez l'ancienne version ici."
                          )
                        }
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-primary hover:underline"
                      >
                        <PenTool className="h-4 w-4" />
                        Modifier les options
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Résumé */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardContent className="p-4 sm:p-5">
              <h2 className="font-display text-lg font-semibold">Récapitulatif</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Sous-total articles</span>
                  <span>{formatXOF(articlesSubtotal)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Personnalisation</span>
                  <span>{formatXOF(customizationTotal)}</span>
                </div>
                <Separator className="my-3" />
                <div className="flex justify-between gap-2 text-base font-bold">
                  <span>TOTAL ESTIMÉ</span>
                  <span className="text-primary">{formatXOF(estimatedTotal)}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Les frais de livraison sont calculés à l&apos;étape suivante selon votre pays.
              </p>

              <Button asChild className="mt-4 h-11 w-full text-base">
                <Link to="/commande">
                  Passer la commande
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="mt-2 h-11 w-full">
                <Link to="/catalogue">Continuer mes achats</Link>
              </Button>

              <p className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                Vos personnalisations sont conservées jusqu&apos;à la commande.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
