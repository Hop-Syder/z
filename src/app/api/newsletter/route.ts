import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const email = (body?.email || '').trim().toLowerCase()
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: 'Veuillez saisir une adresse e-mail valide.' }, { status: 400 })
  }
  await db.newsletterSubscriber.upsert({
    where: { email },
    update: {},
    create: { email },
  })
  return NextResponse.json({
    ok: true,
    message: 'Inscription confirmée ! Vous recevrez nos nouveautés et offres en avant-première.',
  })
}
