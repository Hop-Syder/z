import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const { searchParams } = new URL(req.url)
  const actor = (searchParams.get('actor') || '').trim()
  const action = (searchParams.get('action') || '').trim()

  const where: { actor?: { contains: string; mode: 'insensitive' }; action?: string } = {}
  if (actor) where.actor = { contains: actor, mode: 'insensitive' }
  if (action) where.action = action

  const [entries, actions] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    db.auditLog.findMany({
      select: { action: true },
      distinct: ['action'],
      orderBy: { action: 'asc' },
    }),
  ])

  return NextResponse.json({
    entries,
    actions: actions.map((a) => a.action),
  })
}
