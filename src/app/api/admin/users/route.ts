import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can, ADMIN_ROLES } from '@/lib/admin-permissions'
import { hashPassword } from '@/lib/auth'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'users')) return forbidden()

  const users = await db.adminUser.findMany({
    select: { id: true, username: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ users })
}

export async function POST(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const body = await req.json().catch(() => null)
  const username = (body?.username || '').trim().toLowerCase()
  const name = (body?.name || '').trim()
  const role = (body?.role || '').trim()
  const password = body?.password || ''

  if (!username || !/^[a-z0-9_.-]{3,30}$/.test(username)) {
    return NextResponse.json(
      { error: "L'identifiant doit contenir 3 à 30 caractères (lettres minuscules, chiffres, . _ -)." },
      { status: 400 }
    )
  }
  if (!ADMIN_ROLES.some((r) => r.id === role)) {
    return NextResponse.json({ error: 'Rôle invalide.' }, { status: 400 })
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, { status: 400 })
  }

  const existing = await db.adminUser.findUnique({ where: { username } })
  if (existing) {
    return NextResponse.json({ error: 'Cet identifiant administrateur existe déjà.' }, { status: 409 })
  }

  const user = await db.adminUser.create({
    data: { username, name, role, passwordHash: hashPassword(password) },
  })
  await logAudit(account.username, 'user_create', username, `Rôle : ${role}`)
  return NextResponse.json({
    user: { id: user.id, username: user.username, name: user.name, role: user.role, createdAt: user.createdAt },
  })
}
