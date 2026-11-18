import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCustomer } from '@/lib/session-server'
import { hashPassword, verifyPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const customer = await getCustomer()
  if (!customer) return NextResponse.json({ error: 'Connectez-vous d\'abord.' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const current = body?.currentPassword || ''
  const next = body?.newPassword || ''

  if (!verifyPassword(current, customer.passwordHash)) {
    return NextResponse.json({ error: 'Mot de passe actuel incorrect.' }, { status: 400 })
  }
  if (next.length < 6) {
    return NextResponse.json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' }, { status: 400 })
  }
  await db.customer.update({
    where: { id: customer.id },
    data: { passwordHash: hashPassword(next) },
  })
  return NextResponse.json({ ok: true, message: 'Mot de passe mis à jour.' })
}
