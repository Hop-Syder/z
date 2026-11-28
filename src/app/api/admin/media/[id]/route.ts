import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs/promises'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { logAudit } from '@/lib/admin-audit'
import { parseJson } from '@/lib/session-server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Recherche toutes les utilisations d'une URL de média dans les contenus. */
async function findMediaUsage(url: string): Promise<string[]> {
  const usedIn: string[] = []

  const [products, categories, settings, customRequests, pages, orderItems] = await Promise.all([
    db.product.findMany({ select: { name: true, images: true } }),
    db.category.findMany({ select: { name: true, image: true } }),
    db.setting.findMany({ select: { key: true, value: true } }),
    db.customRequest.findMany({ select: { name: true, attachments: true } }),
    db.page.findMany({ select: { title: true, content: true } }),
    db.orderItem.findMany({ select: { name: true, image: true, order: { select: { number: true } } } }),
  ])

  for (const p of products) {
    const images = parseJson<string[]>(p.images, [])
    if (images.includes(url)) usedIn.push(`Produit : ${p.name}`)
  }
  for (const c of categories) {
    if (c.image === url) usedIn.push(`Catégorie : ${c.name}`)
  }
  for (const s of settings) {
    if (s.value.includes(url)) usedIn.push(`Réglage : ${s.key}`)
  }
  for (const r of customRequests) {
    const attachments = parseJson<string[]>(r.attachments, [])
    if (attachments.includes(url)) usedIn.push(`Demande sur mesure : ${r.name}`)
  }
  for (const pg of pages) {
    if (pg.content.includes(url)) usedIn.push(`Page : ${pg.title}`)
  }
  for (const item of orderItems) {
    if (item.image === url) usedIn.push(`Commande ${item.order?.number || ''} : ${item.name}`)
  }

  return usedIn
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'media')) return forbidden()

  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  const existing = await db.media.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Média introuvable.' }, { status: 404 })

  const data: { filename?: string; alt?: string } = {}
  if (body && typeof body.filename === 'string' && body.filename.trim()) {
    data.filename = body.filename.trim()
  }
  if (body && typeof body.alt === 'string') {
    data.alt = body.alt.trim()
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Aucune modification fournie.' }, { status: 400 })
  }

  const media = await db.media.update({ where: { id }, data })
  await logAudit(account.username, 'media_update', existing.url)
  return NextResponse.json({ media })
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'media')) return forbidden()

  const { id } = await ctx.params
  const { searchParams } = new URL(req.url)
  const force = searchParams.get('force') === '1'

  const media = await db.media.findUnique({ where: { id } })
  if (!media) return NextResponse.json({ error: 'Média introuvable.' }, { status: 404 })

  if (!force) {
    const usedIn = await findMediaUsage(media.url)
    if (usedIn.length > 0) {
      return NextResponse.json({ error: 'Média utilisé dans des contenus.', usedIn }, { status: 409 })
    }
  }

  // Suppression du fichier physique confinée à public/uploads (échec non bloquant)
  try {
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads')
    const filePath = path.resolve(process.cwd(), 'public', media.url.replace(/^\/+/, ''))
    if (filePath.startsWith(uploadsDir + path.sep)) {
      await fs.unlink(filePath)
    }
  } catch {
    // Fichier déjà absent ou déplacé : on supprime quand même la référence.
  }

  await db.media.delete({ where: { id } })
  await logAudit(account.username, 'media_delete', media.url, force ? 'Suppression forcée malgré les utilisations' : undefined)
  return NextResponse.json({ ok: true })
}
