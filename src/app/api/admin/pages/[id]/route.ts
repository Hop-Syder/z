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

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'pages')) return forbidden()

  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const existing = await db.page.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Page introuvable.' }, { status: 404 })

  const title = (body?.title || '').trim()
  if (!title) return NextResponse.json({ error: 'Le titre est requis.' }, { status: 400 })

  const slug = slugify((body?.slug || '').trim() || title)
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'Le slug ne peut contenir que des lettres minuscules, des chiffres et des tirets.' }, { status: 400 })
  }
  if (slug !== existing.slug) {
    const conflict = await db.page.findUnique({ where: { slug } })
    if (conflict) return NextResponse.json({ error: 'Une page utilise déjà ce slug.' }, { status: 409 })
  }

  const page = await db.page.update({
    where: { id },
    data: {
      title,
      slug,
      content: typeof body?.content === 'string' ? body.content : existing.content,
      metaDescription: typeof body?.metaDescription === 'string' ? body.metaDescription.trim() : existing.metaDescription,
      published: body?.published === undefined ? existing.published : Boolean(body.published),
    },
  })
  await logAudit(account.username, 'page_update', slug, title)
  return NextResponse.json({ page })
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'pages')) return forbidden()

  const { id } = await ctx.params
  const existing = await db.page.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Page introuvable.' }, { status: 404 })

  await db.page.delete({ where: { id } })
  await logAudit(account.username, 'page_delete', existing.slug, existing.title)
  return NextResponse.json({ ok: true })
}
