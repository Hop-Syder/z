/* Rôles et permissions de l'espace d'administration. */

export type AdminRole = {
  id: string
  label: string
}

export const ADMIN_ROLES: AdminRole[] = [
  { id: 'super_admin', label: 'Super administrateur' },
  { id: 'catalogue', label: 'Gestionnaire de catalogue' },
  { id: 'commandes', label: 'Gestionnaire des commandes' },
  { id: 'production', label: 'Gestionnaire de production' },
  { id: 'editeur', label: 'Éditeur de contenu' },
]

/** Sections accessibles par rôle (super_admin a accès à tout). */
const ROLE_SECTIONS: Record<string, string[]> = {
  super_admin: ['*'],
  catalogue: ['dashboard', 'products', 'categories', 'media', 'promos', 'reviews'],
  commandes: ['dashboard', 'orders', 'clients', 'requests'],
  production: ['dashboard', 'orders', 'clients'],
  editeur: ['dashboard', 'pages', 'home', 'media', 'reviews', 'newsletter'],
}

/** Indique si un rôle peut accéder à une section donnée. Rôle ou section inconnu → false. */
export function can(role: string, section: string): boolean {
  if (!role || !section) return false
  const sections = ROLE_SECTIONS[role]
  if (!sections) return false
  if (sections.includes('*')) return true
  return sections.includes(section)
}

/** Libellé français d'un rôle (fallback : identifiant brut). */
export function roleLabel(role: string): string {
  return ADMIN_ROLES.find((r) => r.id === role)?.label || role
}
