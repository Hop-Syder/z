import { NextRequest, NextResponse } from 'next/server'
import { loginAdmin } from '@/lib/auth-actions'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local'
  const body = await req.json().catch(() => ({}))
  return loginAdmin(body, ip)
}
