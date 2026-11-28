import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { parseJson } from '@/lib/session-server'
import type { OrderDTO, OrderItemDTO, OrderEventDTO, OptionGroup, VariantGroup } from '@/lib/types'

export const dynamic = 'force-dynamic'

function toOrderDTO(order: {
  id: string; number: string; customerName: string; customerPhone: string; customerEmail: string
  country: string; city: string; commune: string; quarter: string; street: string
  deliveryInstructions: string; deliveryMode: string; shippingLabel: string; shippingPrice: number
  shippingDaysMin: number; shippingDaysMax: number; subtotal: number; customizationTotal: number
  discount: number; promoCode: string; total: number; fabricationDays: number; paymentMethod: string
  paymentStatus: string; status: string; trackingNumber: string; internalNotes?: string
  createdAt: Date
  items: {
    id: string; productId: string | null; name: string; image: string; unitBasePrice: number
    unitVariantPrice: number; unitCustomizationPrice: number; variantSelections: string
    optionAnswers: string; quantity: number; lineTotal: number
  }[]
  events: { id: string; status: string; message: string; actor: string; createdAt: Date }[]
}, options?: { includeInternal?: boolean }): OrderDTO {
  return {
    id: order.id,
    number: order.number,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    country: order.country,
    city: order.city,
    commune: order.commune,
    quarter: order.quarter,
    street: order.street,
    deliveryInstructions: order.deliveryInstructions,
    deliveryMode: order.deliveryMode,
    shippingLabel: order.shippingLabel,
    shippingPrice: order.shippingPrice,
    shippingDaysMin: order.shippingDaysMin,
    shippingDaysMax: order.shippingDaysMax,
    subtotal: order.subtotal,
    customizationTotal: order.customizationTotal,
    discount: order.discount,
    promoCode: order.promoCode,
    total: order.total,
    fabricationDays: order.fabricationDays,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    status: order.status as OrderDTO['status'],
    trackingNumber: order.trackingNumber,
    internalNotes: options?.includeInternal === true ? order.internalNotes : undefined,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map<OrderItemDTO>((i) => {
      // Snapshot de configuration stocké avec la commande : { options, variants }
      const snapshot = parseJson<{ options?: OptionGroup[]; variants?: VariantGroup[] }>(i.optionConfig, {})
      const rawVariants = parseJson<Record<string, string>>(i.variantSelections, {})
      const rawAnswers = parseJson<Record<string, string>>(i.optionAnswers, {})

      // Traduction en libellés lisibles (clé = libellé du groupe, valeur = libellé du choix)
      const variantSelections: Record<string, string> = {}
      for (const [id, value] of Object.entries(rawVariants)) {
        const group = snapshot.variants?.find((g) => g.id === id)
        const choice = group?.choices.find((c) => c.value === value)
        variantSelections[group?.label || id] = choice ? choice.label : value
      }
      const optionAnswers: Record<string, string> = {}
      for (const [id, value] of Object.entries(rawAnswers)) {
        const group = snapshot.options?.find((g) => g.id === id)
        const choice = group?.choices?.find((c) => c.value === value)
        optionAnswers[group?.label || id] = choice ? choice.label : value
      }

      return {
        id: i.id,
        productId: i.productId,
        name: i.name,
        image: i.image,
        unitBasePrice: i.unitBasePrice,
        unitVariantPrice: i.unitVariantPrice,
        unitCustomizationPrice: i.unitCustomizationPrice,
        variantSelections,
        optionAnswers,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      }
    }),
    events: order.events.map<OrderEventDTO>((e) => ({
      id: e.id,
      status: e.status,
      message: e.message,
      actor: e.actor,
      createdAt: e.createdAt.toISOString(),
    })),
  }
}

export { toOrderDTO }

/** Suivi public : numéro de commande + téléphone ou e-mail. */
export async function GET(req: NextRequest) {
  const number = (req.nextUrl.searchParams.get('number') || '').trim().toUpperCase()
  const contact = (req.nextUrl.searchParams.get('contact') || '').trim().toLowerCase()

  if (!number || !contact) {
    return NextResponse.json(
      { error: 'Veuillez saisir votre numéro de commande et le téléphone ou l\'e-mail utilisé.' },
      { status: 400 }
    )
  }

  const order = await db.order.findUnique({
    where: { number },
    include: {
      items: true,
      events: { orderBy: { createdAt: 'asc' } },
    },
  })

  if (
    !order ||
    (order.customerPhone.replace(/\s/g, '').toLowerCase() !== contact.replace(/\s/g, '').toLowerCase() &&
      order.customerEmail.toLowerCase() !== contact)
  ) {
    return NextResponse.json(
      { error: 'Aucune commande trouvée avec ces informations. Vérifiez votre numéro et votre contact.' },
      { status: 404 }
    )
  }

  return NextResponse.json({ order: toOrderDTO(order) })
}
