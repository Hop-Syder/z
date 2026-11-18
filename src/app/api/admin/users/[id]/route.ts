import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can, ADMIN_ROLES } from '@/lib/admin-permissions'
import { hashPassword } from '@/lib/auth'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const existing = await db.adminUser.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Administrateur introuvable.' }, { status: 404 })

  const name = typeof body?.name === 'string' ? body.name.trim() : existing.name
  const role = typeof body?.role === 'string' ? body.role : existing.role
  if (!ADMIN_ROLES.some((r) => r.id === role)) {
    return NextResponse.json({ error: 'Rôle invalide.' }, { status: 400 })
  }

  const data: { name: string; role: string; passwordHash?: string } = { name, role }

  // Empêcher de retirer le dernier super_admin.
  if (existing.role === 'super_admin' && role !== 'super_admin') {
    const superCount = await db.adminUser.count({ where: { role: 'super_admin' } })
    if (superCount <= 1) {
      return NextResponse.json(
        { error: 'Impossible de retirer le rôle du dernier super administrateur.' },
        { status: 400 }
      )
    }
  }

  const password = body?.password || ''
  if (password) {
    if (password.length < 6) {
      return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, { status: 400 })
    }
    data.passwordHash = hashPassword(password)
  }

  const user = await db.adminUser.update({ where: { id }, data })
  await logAudit(account.username, 'user_update', user.username, `Rôle : ${user.role}${password ? ', mot de passe réinitialisé' : ''}`)
  return NextResponse.json({
    user: { id: user.id, username: user.username, name: user.name, role: user.role, createdAt: user.createdAt },
  })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const { id } = await ctx.params
  const existing = await db.adminUser.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Administrateur introuvable.' }, { status: 404 })

  if (existing.id === account.id) {
    return NextResponse.json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' }, { status: 400 })
  }
  if (existing.role === 'super_admin') {
    const superCount = await db.adminUser.count({ where: { role: 'super_admin' } })
    if (superCount <= 1) {
      return NextResponse.json(
        { error: 'Impossible de supprimer le dernier super administrateur.' },
        { status: 400 }
      )
    }
  }

  // Révoquer les sessions de l'administrateur supprimé.
  await db.session.deleteMany({ where: { adminUserId: id } })
  await db.adminUser.delete({ where: { id } })
  await logAudit(account.username, 'user_delete', existing.username)
  return NextResponse.json({ ok: true })
}
