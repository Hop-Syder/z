import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { logAudit } from '@/lib/admin-audit'
import { parseJson } from '@/lib/session-server'

export const dynamic = 'force-dynamic'

type ProviderConfig = {
  enabled: boolean
  label: string
  instructions: string
  environment: 'demo'
  updatedAt: string
}

const PROVIDER_IDS = ['mobile_money', 'bank_transfer', 'card', 'cod'] as const
type ProviderId = (typeof PROVIDER_IDS)[number]

const PROVIDER_KEYS: Record<ProviderId, string> = {
  mobile_money: 'payments.mobile_money',
  bank_transfer: 'payments.bank_transfer',
  card: 'payments.card',
  cod: 'payments.cod',
}

const PROVIDER_DEFAULTS: Record<ProviderId, { label: string; instructions: string }> = {
  mobile_money: {
    label: 'Mobile Money',
    instructions:
      'Envoyez le paiement par MTN MoMo ou Moov Money au numéro affiché après commande, puis communiquez l\'identifiant de transaction.',
  },
  bank_transfer: {
    label: 'Virement bancaire',
    instructions: 'Effectuez un virement sur le compte bancaire communiqué après commande et envoyez le reçu.',
  },
  card: {
    label: 'Carte bancaire',
    instructions: 'Le paiement par carte sera disponible prochainement.',
  },
  cod: {
    label: 'Paiement à la livraison',
    instructions: 'Payez en espèces à la réception de votre colis.',
  },
}

function defaultProvider(id: ProviderId): ProviderConfig {
  const base = PROVIDER_DEFAULTS[id]
  return { enabled: id === 'mobile_money', label: base.label, instructions: base.instructions, environment: 'demo', updatedAt: '' }
}

/** Clés de configuration autorisées pour chaque fournisseur (whitelist). */
function sanitize(id: ProviderId, input: unknown): Partial<Omit<ProviderConfig, 'environment' | 'updatedAt'>> {
  const clean: Partial<Omit<ProviderConfig, 'environment' | 'updatedAt'>> = {}
  if (!input || typeof input !== 'object') return clean
  const raw = input as Record<string, unknown>
  if (typeof raw.enabled === 'boolean') clean.enabled = raw.enabled
  if (typeof raw.label === 'string' && raw.label.trim()) clean.label = raw.label.trim()
  if (typeof raw.instructions === 'string') clean.instructions = raw.instructions
  void id
  return clean
}

export async function GET() {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const rows = await db.setting.findMany({
    where: { key: { in: Object.values(PROVIDER_KEYS) } },
  })
  const byKey = new Map(rows.map((r) => [r.key, r]))

  const providers = {} as Record<ProviderId, ProviderConfig>
  for (const id of PROVIDER_IDS) {
    const row = byKey.get(PROVIDER_KEYS[id])
    const stored = parseJson<Partial<ProviderConfig> | null>(row?.value, null)
    const base = defaultProvider(id)
    providers[id] = {
      enabled: typeof stored?.enabled === 'boolean' ? stored.enabled : base.enabled,
      label: typeof stored?.label === 'string' && stored.label ? stored.label : base.label,
      instructions: typeof stored?.instructions === 'string' ? stored.instructions : base.instructions,
      environment: 'demo',
      updatedAt: typeof stored?.updatedAt === 'string' ? stored.updatedAt : '',
    }
  }

  return NextResponse.json({ providers })
}

export async function PUT(req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (account.role !== 'super_admin') return forbidden()

  const body = await req.json().catch(() => null)
  const input = body?.providers && typeof body.providers === 'object' ? body.providers : body
  if (!input || typeof input !== 'object') {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }

  const now = new Date().toISOString()
  for (const id of PROVIDER_IDS) {
    const patch = sanitize(id, (input as Record<string, unknown>)[id])
    const key = PROVIDER_KEYS[id]
    const existing = await db.setting.findUnique({ where: { key } })
    const stored = parseJson<Partial<ProviderConfig>>(existing?.value, {})
    const base = defaultProvider(id)
    const next: ProviderConfig = {
      enabled: typeof patch.enabled === 'boolean' ? patch.enabled : typeof stored.enabled === 'boolean' ? stored.enabled : base.enabled,
      label: patch.label || (typeof stored.label === 'string' && stored.label ? stored.label : base.label),
      instructions: typeof patch.instructions === 'string' ? patch.instructions : typeof stored.instructions === 'string' ? stored.instructions : base.instructions,
      environment: 'demo',
      updatedAt: now,
    }
    await db.setting.upsert({
      where: { key },
      update: { value: JSON.stringify(next) },
      create: { key, value: JSON.stringify(next) },
    })
  }

  await logAudit(account.username, 'payments_update', 'payments')
  return NextResponse.json({ ok: true })
}
