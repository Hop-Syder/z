import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'
import { ORDER_STATUS } from '@/lib/constants'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('orders')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })

  const order = await db.order.findUnique({ where: { id } })
  if (!order) return NextResponse.json({ error: 'Commande introuvable.' }, { status: 404 })

  const data: Record<string, unknown> = {}
  if (typeof body.status === 'string' && ORDER_STATUS[body.status as keyof typeof ORDER_STATUS]) {
    data.status = body.status
  }
  if (typeof body.paymentStatus === 'string' && ['en_attente', 'confirme', 'rembourse'].includes(body.paymentStatus)) {
    data.paymentStatus = body.paymentStatus
    // Cohérence : un paiement confirmé ne passe jamais par une commande annulée sans statut dédié
    if (body.paymentStatus === 'confirme' && !body.status && order.status === 'recue') {
      data.status = 'paiement_confirme'
    }
  }
  if (typeof body.trackingNumber === 'string') data.trackingNumber = body.trackingNumber.trim()
  if (typeof body.internalNotes === 'string') data.internalNotes = body.internalNotes

  await db.order.update({ where: { id }, data })

  // Événement de chronologie
  const statusChanged = data.status && data.status !== order.status
  const paymentChanged = data.paymentStatus && data.paymentStatus !== order.paymentStatus
  if (statusChanged || paymentChanged || body.eventMessage) {
    let message = (body.eventMessage || '').trim()
    if (!message) {
      if (data.status && ORDER_STATUS[data.status as keyof typeof ORDER_STATUS]) {
        message = ORDER_STATUS[data.status as keyof typeof ORDER_STATUS].description
      }
      if (data.paymentStatus === 'confirme') {
        message = 'Paiement confirmé par l\'atelier.' + (message ? ` ${message}` : '')
      } else if (data.paymentStatus === 'rembourse') {
        message = 'Remboursement effectué.'
      }
    }
    await db.orderEvent.create({
      data: {
        orderId: id,
        status: (data.status as string) || order.status,
        message: message || 'Commande mise à jour.',
        actor: 'admin',
      },
    })
  }

  return NextResponse.json({ ok: true })
}
