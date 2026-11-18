import { NextRequest, NextResponse } from 'next/server'
import { registerCustomer, loginCustomer, logout } from '@/lib/auth-actions'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params
  const ip = req.headers.get('x-forwarded-for') || 'local'
  const body = await req.json().catch(() => ({}))

  switch (action) {
    case 'register':
      return registerCustomer(body)
    case 'login':
      return loginCustomer(body, ip)
    case 'logout':
      return logout('customer')
    default:
      return NextResponse.json({ error: 'Action inconnue.' }, { status: 404 })
  }
}
