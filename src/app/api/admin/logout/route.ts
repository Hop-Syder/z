import { NextResponse } from 'next/server'
import { logout } from '@/lib/auth-actions'

export const dynamic = 'force-dynamic'

export async function POST() {
  return logout('admin')
}
