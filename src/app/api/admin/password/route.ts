import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAdmin } from '@/lib/session-server'
import { hashPassword, verifyPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const admin = await getAdmin()
  if (!admin) return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const current = body?.currentPassword || ''
  const next = body?.newPassword || ''

  const user = await db.adminUser.findFirst()
  if (!user) return NextResponse.json({ error: 'Aucun compte administrateur.' }, { status: 500 })

  if (!verifyPassword(current, user.passwordHash)) {
    return NextResponse.json({ error: 'Mot de passe actuel incorrect.' }, { status: 400 })
  }
  if (next.length < 8) {
    return NextResponse.json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' }, { status: 400 })
  }
  await db.adminUser.update({ where: { id: user.id }, data: { passwordHash: hashPassword(next) } })
  return NextResponse.json({ ok: true, message: 'Mot de passe administrateur mis à jour.' })
}
