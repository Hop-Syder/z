import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const code = (body?.code || '').trim().toUpperCase()
  const subtotal = Math.max(0, Number(body?.subtotal) || 0)

  if (!code) return NextResponse.json({ error: 'Veuillez saisir un code.' }, { status: 400 })

  const promo = await db.promoCode.findUnique({ where: { code } })
  if (!promo || !promo.active) {
    return NextResponse.json({ error: 'Ce code promotionnel n\'est pas valide.' }, { status: 404 })
  }
  if (promo.expiresAt && promo.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Ce code a expiré.' }, { status: 400 })
  }
  if (promo.maxUses > 0 && promo.uses >= promo.maxUses) {
    return NextResponse.json({ error: 'Ce code a atteint sa limite d\'utilisation.' }, { status: 400 })
  }
  if (subtotal < promo.minAmount) {
    return NextResponse.json(
      { error: `Ce code s'applique à partir de ${promo.minAmount} FCFA d'achat.` },
      { status: 400 }
    )
  }
  const discount =
    promo.type === 'percent'
      ? Math.round((subtotal * promo.value) / 100)
      : Math.min(promo.value, subtotal)

  return NextResponse.json({
    valid: true,
    promo: { code: promo.code, type: promo.type, value: promo.value },
    discount,
    message:
      promo.type === 'percent'
        ? `Réduction de ${promo.value} % appliquée.`
        : `Réduction de ${promo.value} FCFA appliquée.`,
  })
}
