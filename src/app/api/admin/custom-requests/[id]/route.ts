import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminSection('requests')
  if (denied) return denied
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })

  const data: Record<string, unknown> = {}
  if (['nouvelle', 'en_cours', 'devis_envoye', 'acceptee', 'refusee'].includes(body.status)) {
    data.status = body.status
  }
  if (typeof body.quoteMessage === 'string') data.quoteMessage = body.quoteMessage
  if (body.quotePrice !== undefined) data.quotePrice = Math.max(0, Number(body.quotePrice) || 0)
  if (body.quoteDays !== undefined) data.quoteDays = Math.max(0, Number(body.quoteDays) || 0)

  try {
    await db.customRequest.update({ where: { id }, data })
  } catch {
    return NextResponse.json({ error: 'Demande introuvable.' }, { status: 404 })
  }
  return NextResponse.json({ ok: true, message: 'Demande mise à jour. Le client peut consulter la proposition depuis son espace.' })
}
