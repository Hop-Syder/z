import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

const EDITABLE_KEYS = [
  'facebookUrl', 'instagramUrl', 'whatsappNumber', 'contactEmail', 'contactPhone',
  'shopAddress', 'announcement', 'mobileMoneyInfo', 'bankTransferInfo',
  'codEnabled', 'cardsEnabled', 'freeShippingThreshold', 'freeShippingCountry', 'demoData',
]

export async function GET() {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const rows = await db.setting.findMany()
  const settings: Record<string, string> = {}
  for (const r of rows) settings[r.key] = r.value
  return NextResponse.json({ settings })
}

export async function PUT(req: NextRequest) {
  const denied = await requireAdminSection('settings')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }
  for (const [key, value] of Object.entries(body)) {
    if (!EDITABLE_KEYS.includes(key)) continue
    await db.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    })
  }
  return NextResponse.json({ ok: true, message: 'Réglages enregistrés.' })
}
