import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'pages')) return forbidden()

  const pages = await db.page.findMany({ orderBy: { updatedAt: 'desc' } })
  return NextResponse.json({ pages })
}

export async function POST(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'pages')) return forbidden()

  const body = await req.json().catch(() => null)
  const title = (body?.title || '').trim()
  const slug = slugify((body?.slug || '').trim() || title)
  const content = typeof body?.content === 'string' ? body.content : ''
  const metaDescription = typeof body?.metaDescription === 'string' ? body.metaDescription.trim() : ''
  const published = body?.published === undefined ? true : Boolean(body.published)

  if (!title) return NextResponse.json({ error: 'Le titre est requis.' }, { status: 400 })
  if (!slug) return NextResponse.json({ error: 'Le slug est requis.' }, { status: 400 })
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'Le slug ne peut contenir que des lettres minuscules, des chiffres et des tirets.' }, { status: 400 })
  }

  const existing = await db.page.findUnique({ where: { slug } })
  if (existing) {
    return NextResponse.json({ error: 'Une page utilise déjà ce slug.' }, { status: 409 })
  }

  const page = await db.page.create({
    data: { slug, title, content, metaDescription, published },
  })
  await logAudit(account.username, 'page_create', slug, title)
  return NextResponse.json({ page })
}
