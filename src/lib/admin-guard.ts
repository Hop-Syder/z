import { NextResponse } from 'next/server'
import { getAdminAccount } from '@/lib/session-server'
import { can } from '@/lib/admin-permissions'

export async function requireAdmin() {
  const admin = await getAdminAccount()
  if (!admin) {
    return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 401 })
  }
  return null
}

/** Session + rôle de l'administrateur connecté, ou réponse d'erreur prête à retourner. */
export async function requireAdminAccount(): Promise<
  { account: { id: string; username: string; role: string }; denied: null }
  | { account: null; denied: NextResponse }
> {
  const account = await getAdminAccount()
  if (!account) {
    return {
      account: null,
      denied: NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 401 }),
    }
  }
  return { account, denied: null }
}

/**
 * Session + permission de section en une étape.
 * Retourne une réponse d'erreur (401/403) à retourner telle quelle, ou null si autorisé.
 */
export async function requireAdminSection(section: string): Promise<NextResponse | null> {
  const account = await getAdminAccount()
  if (!account) {
    return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 401 })
  }
  if (!can(account.role, section)) {
    return NextResponse.json({ error: 'Accès refusé pour votre rôle.' }, { status: 403 })
  }
  return null
}

/** Réponse standard 403 quand le rôle ne permet pas d'accéder à la section. */
export function forbidden() {
  return NextResponse.json({ error: 'Accès refusé pour votre rôle.' }, { status: 403 })
}
