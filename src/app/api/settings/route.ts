import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const rows = await db.setting.findMany()
  const s: Record<string, string> = {}
  for (const r of rows) s[r.key] = r.value
  return NextResponse.json({
    settings: {
      facebookUrl: s.facebookUrl || '',
      instagramUrl: s.instagramUrl || '',
      whatsappNumber: s.whatsappNumber || '',
      contactEmail: s.contactEmail || '',
      contactPhone: s.contactPhone || '',
      shopAddress: s.shopAddress || '',
      announcement: s.announcement || '',
      mobileMoneyInfo: s.mobileMoneyInfo || '',
      bankTransferInfo: s.bankTransferInfo || '',
      codEnabled: s.codEnabled === 'true',
      cardsEnabled: s.cardsEnabled === 'true',
      freeShippingThreshold: Number(s.freeShippingThreshold || 0),
      freeShippingCountry: s.freeShippingCountry || 'Bénin',
      demoData: s.demoData === 'true',
    },
  })
}
