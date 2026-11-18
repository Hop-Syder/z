import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { parseJson } from '@/lib/session-server'
import { getCustomer } from '@/lib/session-server'
import { newOrderNumber } from '@/lib/auth'
import {
  computeCustomizationUnitPrice,
  computeVariantUnitPrice,
} from '@/lib/pricing'
import type { OptionGroup, VariantGroup, QuoteItem } from '@/lib/types'

export const dynamic = 'force-dynamic'

const VALID_PAYMENTS = ['mobile_money', 'bank_transfer', 'card', 'cod']

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })

  const items: QuoteItem[] = Array.isArray(body.items) ? body.items : []
  if (!items.length) return NextResponse.json({ error: 'Votre panier est vide.' }, { status: 400 })

  const customerName = (body.customerName || '').trim()
  const customerPhone = (body.customerPhone || '').trim()
  const customerEmail = (body.customerEmail || '').trim().toLowerCase()
  const country = (body.country || '').trim()
  const city = (body.city || '').trim()
  const commune = (body.commune || '').trim()
  const quarter = (body.quarter || '').trim()
  const street = (body.street || '').trim()
  const deliveryInstructions = (body.deliveryInstructions || '').trim()
  const deliveryMode = (body.deliveryMode || 'domicile').trim()
  const paymentMethod = (body.paymentMethod || 'mobile_money').trim()
  const promoCode = (body.promoCode || '').trim().toUpperCase()

  // Validation des coordonnées
  const missing: string[] = []
  if (!customerName) missing.push('Nom et prénom')
  if (!customerPhone) missing.push('Téléphone')
  if (!customerEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customerEmail)) missing.push('E-mail valide')
  if (!country) missing.push('Pays')
  if (!city) missing.push('Ville')

  const isRetrait = deliveryMode === 'retrait'
  if (!isRetrait) {
    if (!quarter) missing.push('Quartier')
    if (!street) missing.push('Rue ou repère')
  }
  if (missing.length) {
    return NextResponse.json(
      { error: `Champs manquants ou invalides : ${missing.join(', ')}.` },
      { status: 400 }
    )
  }

  // Mode de paiement autorisé ? (cod et carte doivent être activés par l'admin)
  if (!VALID_PAYMENTS.includes(paymentMethod)) {
    return NextResponse.json({ error: 'Mode de paiement non reconnu.' }, { status: 400 })
  }
  const settingsRows = await db.setting.findMany({
    where: { key: { in: ['codEnabled', 'cardsEnabled'] } },
  })
  const sMap: Record<string, string> = {}
  for (const s of settingsRows) sMap[s.key] = s.value
  if (paymentMethod === 'cod' && sMap.codEnabled !== 'true') {
    return NextResponse.json({ error: 'Le paiement à la livraison n\'est pas encore activé.' }, { status: 400 })
  }
  if (paymentMethod === 'card' && sMap.cardsEnabled !== 'true') {
    return NextResponse.json({ error: 'Le paiement par carte n\'est pas encore activé.' }, { status: 400 })
  }

  // --- Recalcul serveur complet (source de vérité) ---
  let subtotal = 0
  let customizationTotal = 0
  let fabricationDaysMax = 0
  const orderItemsData: {
    productId: string
    name: string
    image: string
    unitBasePrice: number
    unitVariantPrice: number
    unitCustomizationPrice: number
    variantSelections: Record<string, string>
    optionAnswers: Record<string, string>
    optionConfig: OptionGroup[]
    quantity: number
    lineTotal: number
  }[] = []

  for (const item of items) {
    const product = await db.product.findUnique({ where: { id: item.productId } })
    if (!product || !product.active) {
      return NextResponse.json(
        { error: `Le produit « ${item.productId} » n'est plus disponible. Retirez-le du panier puis réessayez.` },
        { status: 400 }
      )
    }
    const variants = parseJson<VariantGroup[]>(product.variants, [])
    const optionsConfig = parseJson<OptionGroup[]>(product.optionsConfig, [])
    const images = parseJson<string[]>(product.images, [])
    const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1))

    const unitVariantPrice = computeVariantUnitPrice(variants, item.variantSelections || {})
    const unitCustomizationPrice = computeCustomizationUnitPrice(optionsConfig, item.optionAnswers || {})
    const lineTotal = (product.basePrice + unitVariantPrice + unitCustomizationPrice) * quantity

    subtotal += lineTotal
    customizationTotal += unitCustomizationPrice * quantity
    fabricationDaysMax = Math.max(fabricationDaysMax, product.fabricationDays)

    orderItemsData.push({
      productId: product.id,
      name: product.name,
      image: images[0] || '',
      unitBasePrice: product.basePrice,
      unitVariantPrice,
      unitCustomizationPrice,
      variantSelections: item.variantSelections || {},
      optionAnswers: item.optionAnswers || {},
      optionConfig: optionsConfig,
      variantGroups: variants,
      quantity,
      lineTotal,
    })
  }

  // Remise
  let discount = 0
  let appliedPromo = ''
  if (promoCode) {
    const p = await db.promoCode.findUnique({ where: { code: promoCode } })
    if (
      p && p.active &&
      (!p.expiresAt || p.expiresAt >= new Date()) &&
      (p.maxUses === 0 || p.uses < p.maxUses) &&
      subtotal >= p.minAmount
    ) {
      discount = p.type === 'percent' ? Math.round((subtotal * p.value) / 100) : Math.min(p.value, subtotal)
      appliedPromo = p.code
      await db.promoCode.update({ where: { id: p.id }, data: { uses: { increment: 1 } } })
    }
  }

  // Livraison : le tarif doit exister en base pour ce pays/ville (sauf retrait)
  let shippingPrice = 0
  let shippingLabel = 'Retrait à l\'atelier'
  let shippingDaysMin = 0
  let shippingDaysMax = 0
  const shippingRateId = (body.shippingRateId || '').trim()

  if (isRetrait) {
    const rate = await db.shippingRate.findFirst({
      where: { active: true, mode: 'retrait', country: { equals: country } },
    })
    shippingLabel = rate ? `${rate.carrier}` : 'Retrait à l\'atelier'
    shippingPrice = 0
  } else {
    let rate = shippingRateId
      ? await db.shippingRate.findUnique({ where: { id: shippingRateId } })
      : null
    if (!rate || !rate.active) {
      // fallback : tarif du mode demandé de préférence, puis tarif ville, puis tarif national
      const rates = await db.shippingRate.findMany({
        where: { active: true, country: { equals: country } },
        orderBy: { price: 'asc' },
      })
      const cityRates = rates.filter(
        (r) => r.city && city && r.city.toLowerCase() === city.toLowerCase()
      )
      const nationalRates = rates.filter((r) => !r.city)
      const pool = [...cityRates, ...nationalRates]
      rate =
        pool.find((r) => r.mode === deliveryMode) ||
        pool.find((r) => r.mode !== 'retrait') ||
        pool[0] ||
        null
    }
    if (!rate) {
      return NextResponse.json(
        { error: 'Aucun tarif de livraison configuré pour cette destination. Veuillez demander un devis.' },
        { status: 400 }
      )
    }
    // Livraison offerte selon seuil administrateur
    const settingsRows2 = await db.setting.findMany({
      where: { key: { in: ['freeShippingThreshold', 'freeShippingCountry'] } },
    })
    const sMap2: Record<string, string> = {}
    for (const s of settingsRows2) sMap2[s.key] = s.value
    const threshold = Number(sMap2.freeShippingThreshold || 0)
    const freeCountry = sMap2.freeShippingCountry || 'Bénin'
    const freeShipping = threshold > 0 && country === freeCountry && subtotal - discount >= threshold

    shippingPrice = freeShipping ? 0 : rate.price
    shippingLabel = `${rate.carrier || rate.mode} — ${rate.city || rate.country}`
    shippingDaysMin = rate.daysMin
    shippingDaysMax = rate.daysMax
  }

  const total = Math.max(0, subtotal - discount + shippingPrice)

  // Client connecté ?
  const account = await getCustomer()

  const number = newOrderNumber()
  const order = await db.order.create({
    data: {
      number,
      customerId: account?.id ?? null,
      customerName,
      customerPhone,
      customerEmail,
      country,
      city,
      commune,
      quarter,
      street: isRetrait ? 'Retrait à l\'atelier Alixco Luxe' : street,
      deliveryInstructions,
      deliveryMode,
      shippingLabel,
      shippingPrice,
      shippingDaysMin,
      shippingDaysMax,
      subtotal,
      customizationTotal,
      discount,
      promoCode: appliedPromo,
      total,
      fabricationDays: fabricationDaysMax,
      paymentMethod,
      paymentStatus: 'en_attente',
      status: 'recue',
      items: {
        create: orderItemsData.map((d) => ({
          productId: d.productId,
          name: d.name,
          image: d.image,
          unitBasePrice: d.unitBasePrice,
          unitVariantPrice: d.unitVariantPrice,
          unitCustomizationPrice: d.unitCustomizationPrice,
          variantSelections: JSON.stringify(d.variantSelections),
          optionAnswers: JSON.stringify(d.optionAnswers),
          optionConfig: JSON.stringify({ options: d.optionConfig, variants: d.variantGroups }),
          quantity: d.quantity,
          lineTotal: d.lineTotal,
        })),
      },
      events: {
        create: {
          status: 'recue',
          message: 'Commande reçue. L\'atelier Alixco Luxe a pris en charge votre demande.',
          actor: 'system',
        },
      },
    },
    include: { items: true },
  })

  // Incrémenter les compteurs de ventes
  for (const d of orderItemsData) {
    await db.product.update({
      where: { id: d.productId },
      data: { salesCount: { increment: d.quantity } },
    })
  }

  return NextResponse.json({
    ok: true,
    number: order.number,
    total: order.total,
    paymentStatus: order.paymentStatus,
    message:
      'Commande enregistrée. Elle est en attente de confirmation de paiement — vous recevrez les instructions par e-mail / WhatsApp.',
  })
}
