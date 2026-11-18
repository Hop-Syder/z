import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const page = await db.page.findUnique({
    where: { slug },
    select: { slug: true, title: true, content: true, metaDescription: true, updatedAt: true, published: true },
  })
  if (!page || !page.published) {
    return NextResponse.json({ error: 'Page introuvable' }, { status: 404 })
  }
  return NextResponse.json({
    page: {
      slug: page.slug,
      title: page.title,
      content: page.content,
      metaDescription: page.metaDescription,
      updatedAt: page.updatedAt.toISOString(),
    },
  })
}
