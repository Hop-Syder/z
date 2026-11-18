import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { parseJson } from '@/lib/session-server'
import { resolveShippingOptions, rateForDestination } from '@/lib/shipping'
import {
  computeCustomizationUnitPrice,
  computeVariantUnitPrice,
  validateOptionAnswers,
  validateVariantSelections,
} from '@/lib/pricing'
import type { OptionGroup, VariantGroup, QuoteItem, ShippingOption } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * Recalcule TOUT côté serveur : prix unitaires, personnalisation, remise, livraison.
 * Le montant calculé dans le navigateur n'est jamais considéré comme fiable.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const items: QuoteItem[] = Array.isArray(body?.items) ? body.items : []
  const promoCode = (body?.promoCode || '').trim().toUpperCase()
  const country = (body?.country || '').trim()
  const city = (body?.city || '').trim()
  const shippingRateId = (body?.shippingRateId || '').trim()

  if (!items.length) {
    return NextResponse.json({ error: 'Votre panier est vide.' }, { status: 400 })
  }

  const validatedItems: {
    key: string
    productId: string
    name: string
    slug: string
    image: string
    basePrice: number
    unitVariantPrice: number
    unitCustomizationPrice: number
    unitPrice: number
    lineTotal: number
    quantity: number
    errors: string[]
    optionConfig: OptionGroup[]
    variantGroups: VariantGroup[]
    availability: string
    fabricationDays: number
    color: string
  }[] = []

  let fabricationDaysMax = 0

  for (const item of items) {
    const errors: string[] = []
    const product = await db.product.findUnique({
      where: { id: item.productId },
      include: { category: { select: { name: true, slug: true } } },
    })
    if (!product || !product.active) {
      validatedItems.push({
        key: '', productId: item.productId, name: 'Produit indisponible', slug: '', image: '',
        basePrice: 0, unitVariantPrice: 0, unitCustomizationPrice: 0, unitPrice: 0, lineTotal: 0,
        quantity: item.quantity, errors: ['Ce produit n\'est plus disponible.'],
        optionConfig: [], variantGroups: [], availability: '', fabricationDays: 0, color: item.color || '',
      })
      continue
    }

    const variants = parseJson<VariantGroup[]>(product.variants, [])
    const optionsConfig = parseJson<OptionGroup[]>(product.optionsConfig, [])

    // Validation serveur des variantes et options
    errors.push(...validateVariantSelections(variants, item.variantSelections || {}))
    errors.push(...validateOptionAnswers(optionsConfig, item.optionAnswers || {}))

    const unitVariantPrice = computeVariantUnitPrice(variants, item.variantSelections || {})
    const unitCustomizationPrice = computeCustomizationUnitPrice(optionsConfig, item.optionAnswers || {})
    const unitPrice = product.basePrice + unitVariantPrice + unitCustomizationPrice
    const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1))
    const images = parseJson<string[]>(product.images, [])

    fabricationDaysMax = Math.max(fabricationDaysMax, product.fabricationDays)

    validatedItems.push({
      key: '',
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: images[0] || '',
      basePrice: product.basePrice,
      unitVariantPrice,
      unitCustomizationPrice,
      unitPrice,
      lineTotal: unitPrice * quantity,
      quantity,
      errors,
      optionConfig: optionsConfig,
      variantGroups: variants,
      availability: product.availability,
      fabricationDays: product.fabricationDays,
      color: item.color || '',
    })
  }

  const subtotal = validatedItems.reduce((acc, i) => acc + i.lineTotal, 0)
  const customizationTotal = validatedItems.reduce(
    (acc, i) => acc + i.unitCustomizationPrice * i.quantity,
    0
  )

  // Remise promotionnelle
  let discount = 0
  let promo = null
  let promoError = ''
  if (promoCode) {
    const p = await db.promoCode.findUnique({ where: { code: promoCode } })
    if (!p || !p.active || (p.expiresAt && p.expiresAt < new Date()) || (p.maxUses > 0 && p.uses >= p.maxUses)) {
      promoError = 'Ce code promotionnel n\'est pas valide.'
    } else if (subtotal < p.minAmount) {
      promoError = `Ce code s'applique à partir de ${p.minAmount} FCFA d'achat.`
    } else {
      discount =
        p.type === 'percent' ? Math.round((subtotal * p.value) / 100) : Math.min(p.value, subtotal)
      promo = { code: p.code, type: p.type, value: p.value, discount }
    }
  }

  // Options de livraison (pays/ville configurés par l'administrateur)
  let shippingOptions: ShippingOption[] = []
  let shippingNotAvailable = false
  let shippingMessage = ''
  if (country) {
    const { options } = await resolveShippingOptions(country, city)
    shippingOptions = options
    if (!options.length) {
      shippingNotAvailable = true
      shippingMessage =
        'Aucun tarif de livraison n\'est configuré pour cette destination : vous pourrez demander un devis après avoir validé votre commande.'
    }
  }

  // Frais de livraison du mode sélectionné + livraison offerte si seuil atteint
  let shipping = 0
  let selectedOption: ShippingOption | null = null
  if (shippingRateId) {
    selectedOption = shippingOptions.find((o) => o.id === shippingRateId) || null
    if (!selectedOption) {
      // le tarif demandé n'apparaît pas dans les options : l'accepter uniquement
      // s'il correspond réellement à cette destination (anti-falsification)
      const matched = await rateForDestination(country, city, shippingRateId)
      if (matched) {
        selectedOption = {
          id: matched.id, country: matched.country, city: matched.city, zone: matched.zone,
          mode: matched.mode, carrier: matched.carrier, price: matched.price,
          daysMin: matched.daysMin, daysMax: matched.daysMax,
        }
        shippingOptions.push(selectedOption)
      }
    }
  }
  const settingsRows = await db.setting.findMany({ where: { key: { in: ['freeShippingThreshold', 'freeShippingCountry'] } } })
  const sMap: Record<string, string> = {}
  for (const s of settingsRows) sMap[s.key] = s.value
  const threshold = Number(sMap.freeShippingThreshold || 0)
  const freeCountry = sMap.freeShippingCountry || 'Bénin'
  const freeShippingApplied =
    threshold > 0 && country === freeCountry && subtotal - discount >= threshold

  shipping = selectedOption
    ? freeShippingApplied
      ? 0
      : selectedOption.price
    : 0

  const total = Math.max(0, subtotal - discount + shipping)

  return NextResponse.json({
    items: validatedItems,
    subtotal,
    customizationTotal,
    promo,
    promoError,
    discount,
    shippingOptions,
    shippingNotAvailable,
    shippingMessage,
    freeShippingApplied,
    fabricationDaysMax,
    totals: { subtotal, discount, shipping, total },
  })
}
