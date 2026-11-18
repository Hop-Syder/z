import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import path from 'path'
import fs from 'fs/promises'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }
const MAX_SIZE = 5 * 1024 * 1024 // 5 Mo

export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'media')) return forbidden()

  const media = await db.media.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ media })
}

/** Import d'images dans la médiathèque (mêmes règles que /api/upload). */
export async function POST(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'media')) return forbidden()

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'Aucun fichier reçu.' }, { status: 400 })

    if (!ALLOWED[file.type]) {
      return NextResponse.json(
        { error: 'Format non autorisé. Formats acceptés : JPG, PNG, WebP, GIF.' },
        { status: 400 }
      )
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Fichier trop volumineux (5 Mo maximum).' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    // Vérification des magic bytes pour bloquer les faux fichiers image
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8
    const isGif = buffer[0] === 0x47 && buffer[1] === 0x49
    const isWebp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
    if (!isPng && !isJpg && !isGif && !isWebp) {
      return NextResponse.json({ error: "Le contenu du fichier n'est pas une image valide." }, { status: 400 })
    }

    const dir = path.join(process.cwd(), 'public', 'uploads')
    await fs.mkdir(dir, { recursive: true })
    const ext = ALLOWED[file.type]
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
    await fs.writeFile(path.join(dir, name), buffer)

    const url = `/uploads/${name}`
    const media = await db.media.create({
      data: {
        url,
        filename: file.name || name,
        size: file.size,
        type: file.type,
      },
    })

    await logAudit(account.username, 'media_upload', url)
    return NextResponse.json({ media })
  } catch {
    return NextResponse.json({ error: "Échec de l'import. Veuillez réessayer." }, { status: 500 })
  }
}
