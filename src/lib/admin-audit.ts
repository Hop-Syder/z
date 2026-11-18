import { db } from '@/lib/db'

/**
 * Journalise une action sensible dans AuditLog.
 * Ne doit jamais faire échouer la requête principale : erreurs ignorées.
 */
export async function logAudit(actor: string, action: string, target: string, detail?: string) {
  try {
    await db.auditLog.create({
      data: {
        actor: actor || 'inconnu',
        action,
        target: target || '',
        detail: detail || '',
      },
    })
  } catch {
    // La journalisation ne doit jamais bloquer la requête principale.
  }
}
