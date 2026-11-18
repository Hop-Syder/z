import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'
import { parseJson } from '@/lib/session-server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const denied = await requireAdminSection('requests')
  if (denied) return denied
  const status = req.nextUrl.searchParams.get('status') || ''
  const where: Record<string, unknown> = status ? { status } : {}
  const requests = await db.customRequest.findMany({
    where, orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({
    requests: requests.map((r) => ({
      id: r.id, name: r.name, phone: r.phone, email: r.email, type: r.type,
      description: r.description, budget: r.budget, dimensions: r.dimensions,
      desiredDate: r.desiredDate, inspiration: r.inspiration,
      attachments: parseJson<string[]>(r.attachments, []),
      status: r.status, quoteMessage: r.quoteMessage, quotePrice: r.quotePrice,
      quoteDays: r.quoteDays, createdAt: r.createdAt.toISOString(),
    })),
  })
}
