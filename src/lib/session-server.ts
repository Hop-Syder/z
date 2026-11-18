import { db } from '@/lib/db'
import { cookies } from 'next/headers'

export const CUSTOMER_COOKIE = 'alixco_session'
export const ADMIN_COOKIE = 'alixco_admin'

/** Récupère le client connecté (ou null). */
export async function getCustomer() {
  const store = await cookies()
  const token = store.get(CUSTOMER_COOKIE)?.value
  if (!token) return null
  const session = await db.session.findUnique({
    where: { id: token },
    include: { customer: true },
  })
  if (!session || session.role !== 'customer' || session.expiresAt < new Date()) return null
  return session.customer
}

/** Récupère la session admin (ou null), avec le compte administrateur rattaché. */
export async function getAdmin() {
  const store = await cookies()
  const token = store.get(ADMIN_COOKIE)?.value
  if (!token) return null
  const session = await db.session.findUnique({
    where: { id: token },
    include: { adminUser: true },
  })
  if (!session || session.role !== 'admin' || session.expiresAt < new Date()) return null
  return session
}

/** Compte administrateur connecté : { username, role, id }. */
export async function getAdminAccount() {
  const session = await getAdmin()
  if (!session) return null
  if (session.adminUser) {
    return {
      id: session.adminUser.id,
      username: session.adminUser.username,
      role: session.adminUser.role || 'super_admin',
    }
  }
  // Session sans compte rattaché (admin supprimé) : accès refusé.
  return null
}

/** Parse sûr d'un champ JSON stocké en String. */
export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}
