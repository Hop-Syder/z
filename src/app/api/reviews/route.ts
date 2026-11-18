import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const productId = body?.productId
  const name = (body?.name || '').trim()
  const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5))
  const text = (body?.text || '').trim()

  if (!productId || !name || !text) {
    return NextResponse.json({ error: 'Nom, note et avis sont requis.' }, { status: 400 })
  }
  const product = await db.product.findUnique({ where: { id: productId } })
  if (!product) return NextResponse.json({ error: 'Produit introuvable.' }, { status: 404 })

  await db.review.create({ data: { productId, name, rating, text, approved: false } })
  return NextResponse.json({
    ok: true,
    message: 'Merci ! Votre avis sera publié après validation par l\'atelier.',
  })
}
