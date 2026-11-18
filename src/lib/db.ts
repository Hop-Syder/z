import { PrismaClient } from '@prisma/client'

/**
 * Version de schéma : incrémenter après `db:push` permet au serveur de dev de
 * recréer le client Prisma (le singleton global garde sinon l'ancien schéma).
 */
const PRISMA_SCHEMA_VERSION = 'v2-media-pages-audit'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  prismaSchemaVersion: string | undefined
}

if (globalForPrisma.prisma && globalForPrisma.prismaSchemaVersion !== PRISMA_SCHEMA_VERSION) {
  globalForPrisma.prisma = undefined
}
globalForPrisma.prismaSchemaVersion = PRISMA_SCHEMA_VERSION

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
