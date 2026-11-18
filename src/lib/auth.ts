import crypto from 'crypto'

/** Hash de mot de passe avec scrypt (salt aléatoire). Format: salt:hash */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

/** Vérification d'un mot de passe contre le hash stocké. */
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(':')
    if (!salt || !hash) return false
    const candidate = crypto.scryptSync(password, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
  } catch {
    return false
  }
}

/** Jeton de session aléatoire. */
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export function newOrderNumber(): string {
  const now = new Date()
  const y = now.getFullYear().toString().slice(2)
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `ALX-${y}${m}${d}-${rand}`
}

// --- Limitation des tentatives de connexion (en mémoire) ---
const attempts = new Map<string, { count: number; firstAt: number }>()
const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 8

export function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: now })
    return true
  }
  entry.count += 1
  return entry.count <= MAX_ATTEMPTS
}

export function resetRateLimit(key: string): void {
  attempts.delete(key)
}
