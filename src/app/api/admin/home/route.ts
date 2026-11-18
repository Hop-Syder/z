import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { logAudit } from '@/lib/admin-audit'
import { ALL_HOME_KEYS, HOME_HERO_KEYS, HOME_SHOW_KEYS, buildHomeState } from '@/lib/home-settings'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'home')) return forbidden()

  const rows = await db.setting.findMany({ where: { key: { in: ALL_HOME_KEYS } } })
  return NextResponse.json({ home: buildHomeState(rows) })
}

export async function PUT(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'home')) return forbidden()

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }

  const writes: { key: string; value: string }[] = []

  if (body.hero && typeof body.hero === 'object') {
    for (const [key, value] of Object.entries(body.hero as Record<string, unknown>)) {
      if (!(HOME_HERO_KEYS as readonly string[]).includes(key)) continue
      if (typeof value !== 'string') continue
      writes.push({ key, value: value.trim() })
    }
  }

  if (body.show && typeof body.show === 'object') {
    for (const [key, value] of Object.entries(body.show as Record<string, unknown>)) {
      if (!(HOME_SHOW_KEYS as readonly string[]).includes(key)) continue
      if (typeof value !== 'boolean') continue
      writes.push({ key, value: value ? '1' : '0' })
    }
  }

  for (const w of writes) {
    await db.setting.upsert({
      where: { key: w.key },
      update: { value: w.value },
      create: { key: w.key, value: w.value },
    })
  }

  await logAudit(account.username, 'home_update', 'home', `${writes.length} champ(s) enregistré(s)`)

  const rows = await db.setting.findMany({ where: { key: { in: ALL_HOME_KEYS } } })
  return NextResponse.json({ ok: true, home: buildHomeState(rows) })
}
