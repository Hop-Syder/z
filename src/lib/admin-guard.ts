import { NextResponse } from 'next/server'
import { getAdmin } from '@/lib/session-server'

export async function requireAdmin() {
  const admin = await getAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 401 })
  }
  return null
}
