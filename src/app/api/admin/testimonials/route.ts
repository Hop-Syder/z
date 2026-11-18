import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminSection } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const testimonials = await db.testimonial.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ testimonials })
}

export async function POST(req: NextRequest) {
  const denied = await requireAdminSection('reviews')
  if (denied) return denied
  const body = await req.json().catch(() => null)
  if (!body?.name || !body?.text) {
    return NextResponse.json({ error: 'Nom et texte requis.' }, { status: 400 })
  }
  const t = await db.testimonial.create({
    data: {
      name: body.name, city: body.city || '', text: body.text,
      rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
      product: body.product || '', approved: body.approved !== false, featured: !!body.featured,
    },
  })
  return NextResponse.json({ ok: true, id: t.id })
}
