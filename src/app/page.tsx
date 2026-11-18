'use client'

import { useEffect } from 'react'
import { useHashRoute } from '@/lib/router'
import { useHydrated } from '@/lib/use-hydrated'
import { SiteHeader } from '@/components/shop/site-header'
import { SiteFooter } from '@/components/shop/site-footer'
import { WhatsAppFloat } from '@/components/shop/whatsapp-float'
import { MobileDock } from '@/components/shop/mobile-dock'
import { HomeView } from '@/components/views/home-view'
import { CatalogView } from '@/components/views/catalog-view'
import { ProductView } from '@/components/views/product-view'
import { CartView } from '@/components/views/cart-view'
import { CheckoutView } from '@/components/views/checkout-view'
import { ConfirmationView } from '@/components/views/confirmation-view'
import { TrackView } from '@/components/views/track-view'
import { AccountView } from '@/components/views/account-view'
import { CustomRequestView } from '@/components/views/custom-request-view'
import { InfoView } from '@/components/views/info-view'
import { AdminView } from '@/components/views/admin-view'

export default function Page() {
  const route = useHashRoute()
  const hydrated = useHydrated()

  useEffect(() => {
    if (route.ready) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [route.path, route.ready])

  if (!hydrated || !route.ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" aria-hidden />
          <p className="text-sm text-muted-foreground">Chargement d&apos;Alixco Luxe…</p>
        </div>
      </div>
    )
  }

  const segments = route.segments
  const isAdmin = segments[0] === 'admin'

  let view: React.ReactNode = <HomeView />
  if (segments[0] === 'catalogue') {
    view = <CatalogView query={route.query.toString()} />
  } else if (segments[0] === 'categorie' && segments[1]) {
    view = <CatalogView categorySlug={segments[1]} />
  } else if (segments[0] === 'produit' && segments[1]) {
    view = <ProductView slug={segments[1]} />
  } else if (segments[0] === 'panier') {
    view = <CartView />
  } else if (segments[0] === 'commande') {
    view = <CheckoutView />
  } else if (segments[0] === 'confirmation' && segments[1]) {
    view = <ConfirmationView orderNumber={segments[1]} />
  } else if (segments[0] === 'suivi') {
    view = <TrackView initialNumber={route.query.get('number') || segments[1] || ''} />
  } else if (segments[0] === 'compte') {
    view = <AccountView />
  } else if (segments[0] === 'sur-mesure') {
    view = <CustomRequestView />
  } else if (segments[0] === 'info' && segments[1]) {
    view = <InfoView slug={segments[1]} />
  } else if (isAdmin) {
    view = <AdminView />
  }

  if (isAdmin) {
    return <div className="min-h-screen bg-background">{view}</div>
  }

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
      <SiteHeader />
      <main className="flex-1">{view}</main>
      <SiteFooter />
      <WhatsAppFloat />
      <MobileDock />
    </div>
  )
}
