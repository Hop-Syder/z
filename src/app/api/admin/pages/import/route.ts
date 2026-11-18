import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminAccount, forbidden } from '@/lib/admin-guard'
import { can } from '@/lib/admin-permissions'
import { logAudit } from '@/lib/admin-audit'

export const dynamic = 'force-dynamic'

type InfoPageSeed = { slug: string; title: string; content: string; metaDescription?: string }

/** Pages institutionnelles de repli si INFO_PAGES n'est pas encore présent dans les constantes. */
const DEFAULT_INFO_PAGES: InfoPageSeed[] = [
  {
    slug: 'a-propos',
    title: 'À propos de l\'atelier',
    metaDescription: 'L\'histoire de l\'atelier Alixco Luxe à Cotonou : créations artisanales made in Bénin.',
    content: `Alixco Luxe est un atelier artisanal installé à Cotonou, au Bénin.

Chaque création est façonnée à la main par nos artisans : bijoux gravés, tableaux personnalisés, textiles et objets de décoration. Nous privilégions les matières locales et un travail soigné, dans le respect des traditions tout en laissant place à votre personnalisation.

Notre promesse : des créations uniques, fabriquées sur commande, livrées avec soin partout en Afrique de l'Ouest.`,
  },
  {
    slug: 'cgv',
    title: 'Conditions générales de vente',
    metaDescription: 'Conditions générales de vente de la boutique Alixco Luxe.',
    content: `Les présentes conditions générales régissent les ventes réalisées sur le site Alixco Luxe.

1. Commandes : toute commande passée sur le site fait l'objet d'une confirmation par notre équipe avant fabrication.

2. Prix : les prix sont indiqués en francs CFA (XOF), toutes taxes comprises.

3. Paiement : le paiement s'effectue par Mobile Money, virement bancaire ou à la livraison selon les options disponibles.

4. Fabrication : les délais de fabrication sont indiqués sur chaque fiche produit et varient selon la complexité de la personnalisation.

5. Personnalisation : les aperçus affichés sont indicatifs ; une maquette de validation est envoyée pour les créations complexes.`,
  },
  {
    slug: 'mentions-legales',
    title: 'Mentions légales',
    metaDescription: 'Mentions légales du site Alixco Luxe.',
    content: `Éditeur du site : Alixco Luxe — Atelier artisanal.

Siège : Cotonou, République du Bénin.

Activité : vente en ligne de créations artisanales (bijoux, tableaux, textiles, objets de décoration).

Devise et paiement : francs CFA (XOF). Les passerelles de paiement réelles ne sont pas encore connectées : la boutique fonctionne en mode démonstration honnête affiché aux clients.`,
  },
  {
    slug: 'confidentialite',
    title: 'Politique de confidentialité',
    metaDescription: 'Comment Alixco Luxe collecte et protège vos données personnelles.',
    content: `Nous collectons uniquement les données nécessaires au traitement de vos commandes : nom, e-mail, téléphone et adresses de livraison.

Vos données ne sont jamais revendues ni partagées avec des tiers en dehors des transporteurs nécessaires à la livraison.

Vous pouvez demander la suppression de votre compte et de vos données à tout moment en nous contactant.`,
  },
  {
    slug: 'livraison-retours',
    title: 'Livraison et retours',
    metaDescription: 'Délais de livraison, zones desservies et conditions de retour chez Alixco Luxe.',
    content: `Nous livrons au Bénin et expédions dans plusieurs pays d'Afrique de l'Ouest et Centrale.

Les délais indiqués sur chaque commande comprennent la fabrication, la préparation et le transport. Un numéro de suivi vous est communiqué dès l'expédition.

Étant donné le caractère personnalisé de nos créations, les articles fabriqués sur commande ne peuvent être retournés, sauf défaut de fabrication avéré. Contactez-nous sous 7 jours avec des photos pour toute réclamation.`,
  },
  {
    slug: 'entretien',
    title: 'Entretien des créations',
    metaDescription: 'Conseils d\'entretien des bijoux, tableaux et textiles artisanaux.',
    content: `Bijoux gravés : évitez le contact prolongé avec l'eau, les parfums et les produits chimiques. Essuyez avec un chiffon doux après chaque port.

Tableaux et toiles : évitez l'exposition directe au soleil et l'humidité. Dépoussiérez avec un chiffon sec.

Textiles : lavage à la main ou cycle délicat à l'eau froide, séchage à l'ombre pour préserver les couleurs.`,
  },
  {
    slug: 'guide-tailles',
    title: 'Guide des tailles',
    metaDescription: 'Choisissez la bonne taille pour vos bijoux et textiles personnalisés.',
    content: `Bracelets : mesurez votre poignet avec un ruban souple et ajoutez 1 à 1,5 cm de confort.

Colliers : 40 cm (r ras-de-cou), 45 cm (princesse), 50 cm et plus (sautoir).

Textiles : nos tailles correspondent aux mensurations indiquées sur chaque fiche produit. En cas de doute, choisissez la taille supérieure ou contactez-nous pour un ajustement sur mesure.`,
  },
  {
    slug: 'faq',
    title: 'Questions fréquentes',
    metaDescription: 'Réponses aux questions les plus fréquentes sur les commandes et personnalisations.',
    content: `Comment personnaliser un bijou ? Ouvrez la fiche produit et utilisez le configurateur : votre aperçu se met à jour en temps réel.

Puis-je envoyer ma propre photo ? Oui, pour les tableaux personnalisés, tasses et certains textiles, directement depuis le configurateur.

Quel est le délai de fabrication ? De 2 à 15 jours selon la complexité, indiqué sur chaque fiche produit.

Comment suivre ma commande ? Utilisez la page « Suivre ma commande » avec votre numéro ALX.`,
  },
  {
    slug: 'contact',
    title: 'Contact',
    metaDescription: 'Contactez l\'atelier Alixco Luxe à Cotonou.',
    content: `Une question sur une création, une commande ou un projet sur mesure ?

Atelier : Cotonou, République du Bénin.

Vous pouvez nous joindre par WhatsApp, par téléphone ou par e-mail aux coordonnées affichées en bas de chaque page du site. Pour un projet personnalisé, utilisez la page « Créons ensemble » : notre équipe vous répond avec un devis détaillé.`,
  },
]

export async function POST(_req: NextRequest) {
  const { account, denied } = await requireAdminAccount()
  if (denied) return denied
  if (!can(account.role, 'pages')) return forbidden()

  // INFO_PAGES est défini dans les constantes partagées (données pures, côté serveur).
  let seeds = DEFAULT_INFO_PAGES
  try {
    const mod = (await import('@/lib/constants')) as unknown as { INFO_PAGES?: InfoPageSeed[] }
    if (Array.isArray(mod.INFO_PAGES) && mod.INFO_PAGES.length > 0) seeds = mod.INFO_PAGES
  } catch {
    // Constantes indisponibles : on utilise les pages de repli.
  }

  let created = 0
  for (const seed of seeds) {
    const slug = (seed.slug || '').trim()
    if (!slug) continue
    const existing = await db.page.findUnique({ where: { slug } })
    if (existing) continue // Les éditions existantes sont conservées.
    await db.page.create({
      data: {
        slug,
        title: seed.title || slug,
        content: seed.content || '',
        metaDescription: seed.metaDescription || '',
        published: true,
      },
    })
    created += 1
  }

  await logAudit(account.username, 'pages_import', 'pages', `${created} page(s) créée(s), ${seeds.length} page(s) par défaut`)
  return NextResponse.json({ ok: true, created, total: seeds.length })
}
