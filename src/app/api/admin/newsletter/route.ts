import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied
  const subscribers = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ subscribers })
}
