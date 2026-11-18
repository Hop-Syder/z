import type { OrderStatus } from './types'

/* Libellés et constantes français partagés. */

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; description: string; color: string; icon: string }
> = {
  recue: { label: 'Commande reçue', description: 'Votre commande a bien été enregistrée.', color: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'ClipboardList' },
  paiement_attente: { label: 'Paiement en attente', description: 'Nous attendons la confirmation de votre paiement.', color: 'bg-amber-50 text-amber-800 border-amber-300', icon: 'Clock' },
  paiement_confirme: { label: 'Paiement confirmé', description: 'Votre paiement est confirmé, merci !', color: 'bg-emerald-50 text-emerald-800 border-emerald-300', icon: 'CheckCircle2' },
  personnalisation_a_valider: { label: 'Personnalisation à valider', description: 'Nous vous proposons une maquette de votre personnalisation à valider.', color: 'bg-orange-50 text-orange-800 border-orange-300', icon: 'PenTool' },
  attente_validation_client: { label: 'En attente de votre validation', description: 'Votre action est attendue pour continuer la fabrication.', color: 'bg-orange-50 text-orange-800 border-orange-400', icon: 'UserCheck' },
  preparation: { label: 'En préparation', description: 'Votre création entre en préparation dans l\'atelier.', color: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'PackageOpen' },
  fabrication: { label: 'En cours de fabrication', description: 'Votre création est en cours de fabrication à la main.', color: 'bg-orange-50 text-orange-900 border-orange-300', icon: 'Hammer' },
  controle_qualite: { label: 'Contrôle qualité', description: 'Nous vérifions chaque détail avant l\'expédition.', color: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'SearchCheck' },
  prete_expedition: { label: 'Prête à être expédiée', description: 'Votre colis est prêt et attend le transporteur.', color: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'PackageCheck' },
  expediee: { label: 'Expédiée', description: 'Votre colis est parti vers sa destination.', color: 'bg-stone-100 text-stone-800 border-stone-300', icon: 'Truck' },
  en_livraison: { label: 'En cours de livraison', description: 'Le livreur est en route vers votre adresse.', color: 'bg-orange-50 text-orange-800 border-orange-300', icon: 'Navigation' },
  livree: { label: 'Livrée', description: 'Votre création est arrivée. Merci pour votre confiance !', color: 'bg-emerald-50 text-emerald-800 border-emerald-300', icon: 'PartyPopper' },
  annulee: { label: 'Annulée ou remboursée', description: 'Cette commande a été annulée.', color: 'bg-red-50 text-red-800 border-red-300', icon: 'XCircle' },
}

export const STATUS_ORDER: OrderStatus[] = [
  'recue',
  'paiement_attente',
  'paiement_confirme',
  'personnalisation_a_valider',
  'attente_validation_client',
  'preparation',
  'fabrication',
  'controle_qualite',
  'prete_expedition',
  'expediee',
  'en_livraison',
  'livree',
]

export const PAYMENT_METHODS: Record<string, { label: string; description: string }> = {
  mobile_money: { label: 'Mobile Money', description: 'MTN MoMo / Moov Money — instructions envoyées après commande' },
  bank_transfer: { label: 'Virement bancaire', description: 'Coordonnées communiquées après commande' },
  card: { label: 'Carte bancaire', description: 'Paiement par carte (solution en cours d\'activation)' },
  cod: { label: 'Paiement à la livraison', description: 'Payez en espèces à la réception du colis' },
}

export const PAYMENT_STATUS: Record<string, { label: string; color: string }> = {
  en_attente: { label: 'Paiement en attente', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  confirme: { label: 'Paiement confirmé', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  rembourse: { label: 'Remboursé', color: 'bg-stone-100 text-stone-700 border-stone-300' },
}

export const AVAILABILITY: Record<string, { label: string; description: string; badge: string }> = {
  in_stock: { label: 'Disponible immédiatement', description: 'En stock, expédié rapidement.', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  made_to_order: { label: 'Fabriqué sur commande', description: 'Préparé pour vous dans notre atelier.', badge: 'bg-orange-100 text-orange-800 border-orange-300' },
  custom_only: { label: 'Entièrement sur mesure', description: 'Créé selon votre projet, après devis.', badge: 'bg-stone-900 text-amber-200 border-stone-700' },
}

export const DELIVERY_MODES: Record<string, string> = {
  domicile: 'Livraison à domicile',
  relais: 'Point relais',
  retrait: 'Retrait sur place (atelier)',
  express: 'Livraison express',
  standard: 'Livraison standard',
}

export const CUSTOM_REQUEST_STATUS: Record<string, { label: string; color: string }> = {
  nouvelle: { label: 'Nouvelle demande', color: 'bg-stone-100 text-stone-800 border-stone-300' },
  en_cours: { label: 'En cours d\'étude', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  devis_envoye: { label: 'Devis envoyé', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  acceptee: { label: 'Acceptée — en commande', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  refusee: { label: 'Refusée / abandonnée', color: 'bg-red-100 text-red-800 border-red-300' },
}

/* ----------------------------------------------------------------------------
 * Zones de livraison — Afrique de l'Ouest & Centrale
 * L'atelier est basé à Cotonou (Bénin) ; les grandes villes africaines
 * bénéficient de tarifs dédiés, chaque pays garde un tarif national de repli.
 * -------------------------------------------------------------------------- */

export type ShippingZone = {
  id: string
  label: string
  description: string
}

/** Zones organisées du plus proche au plus lointain de l'atelier. */
export const SHIPPING_ZONES: ShippingZone[] = [
  {
    id: 'benin',
    label: 'Bénin',
    description: 'Atelier de Cotonou : tarifs les plus avantageux, retrait possible à l\'atelier.',
  },
  {
    id: 'sous-region',
    label: 'Sous-région directe',
    description: 'Pays frontaliers : Togo, Niger, Burkina Faso, Ghana, Nigeria.',
  },
  {
    id: 'afrique-ouest',
    label: 'Afrique de l\'Ouest',
    description: 'Côte d\'Ivoire, Sénégal, Mali, Guinée et pays voisins.',
  },
  {
    id: 'afrique-centrale',
    label: 'Afrique centrale',
    description: 'Cameroun, Gabon, Congo et pays du bassin du Congo.',
  },
  {
    id: 'autre',
    label: 'Autres destinations',
    description: 'Destination non couverte : un devis de livraison est proposé.',
  },
]

/** Pays → zone (identifiant de SHIPPING_ZONES). */
export const COUNTRY_ZONE: Record<string, string> = {
  'Bénin': 'benin',
  'Togo': 'sous-region',
  'Niger': 'sous-region',
  'Burkina Faso': 'sous-region',
  'Ghana': 'sous-region',
  'Nigeria': 'sous-region',
  'Côte d\'Ivoire': 'afrique-ouest',
  'Sénégal': 'afrique-ouest',
  'Mali': 'afrique-ouest',
  'Guinée': 'afrique-ouest',
  'Guinée-Bissau': 'afrique-ouest',
  'Gambie': 'afrique-ouest',
  'Sierra Leone': 'afrique-ouest',
  'Liberia': 'afrique-ouest',
  'Mauritanie': 'afrique-ouest',
  'Cap-Vert': 'afrique-ouest',
  'Cameroun': 'afrique-centrale',
  'Gabon': 'afrique-centrale',
  'Congo': 'afrique-centrale',
  'République démocratique du Congo': 'afrique-centrale',
  'Tchad': 'afrique-centrale',
  'République centrafricaine': 'afrique-centrale',
  'Guinée équatoriale': 'afrique-centrale',
  'Autre pays d\'Afrique': 'autre',
}

/** Villes desservies par pays (autocomplétion + correspondance des tarifs). */
export const CITIES_BY_COUNTRY: Record<string, string[]> = {
  'Bénin': [
    'Cotonou', 'Porto-Novo', 'Abomey-Calavi', 'Godomey', 'Sèmè-Kpodji', 'Ouidah',
    'Akpro-Missérété', 'Adjarra', 'Avrankou', 'Allada', 'Tori-Bossito', 'Zè',
    'Comè', 'Kétou', 'Pobè', 'Covè', 'Lokossa', 'Athiémé', 'Aplahoué', 'Dogbo',
    'Grand-Popo', 'Houéyogbé', 'Bantè', 'Abomey', 'Bohicon', 'Djidja', 'Savalou',
    'Savè', 'Dassa-Zoumè', 'Ouèssè', 'Zagnanado', 'Parakou', 'Tchaourou', 'Nikki',
    'Pèrèrè', 'Kalalé', 'Bembèrèkè', 'Kandi', 'Malanville', 'Banikoara',
    'Ségbana', 'Natitingou', 'Djougou', 'Kouandé', 'Matéri', 'Kérou', 'Copargo',
    'Bassila', 'Sinendé',
  ],
  'Togo': [
    'Lomé', 'Kara', 'Sokodé', 'Kpalimé', 'Atakpamé', 'Aného', 'Tsévié', 'Vogan',
    'Badou', 'Bassar', 'Dapaong', 'Cinkassé',
  ],
  'Niger': [
    'Niamey', 'Maradi', 'Zinder', 'Tahoua', 'Dosso', 'Agadez', 'Birni-N\'Konni',
    'Dogondoutchi',
  ],
  'Burkina Faso': [
    'Ouagadougou', 'Bobo-Dioulasso', 'Koudougou', 'Banfora', 'Ouahigouya', 'Kaya',
    'Tenkodogo', 'Fada-Ngourma',
  ],
  'Ghana': [
    'Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Cape Coast', 'Tema', 'Ho', 'Sunyani',
  ],
  'Nigeria': [
    'Lagos', 'Abuja', 'Ibadan', 'Kano', 'Port Harcourt', 'Enugu', 'Kaduna',
    'Benin City', 'Calabar', 'Abeokuta',
  ],
  'Côte d\'Ivoire': [
    'Abidjan', 'Yamoussoukro', 'Bouaké', 'San-Pédro', 'Korhogo', 'Daloa', 'Man',
    'Gagnoa', 'Abengourou', 'Grand-Bassam',
  ],
  'Sénégal': [
    'Dakar', 'Thiès', 'Touba', 'Mbour', 'Saint-Louis', 'Ziguinchor', 'Kaolack',
    'Diourbel', 'Rufisque', 'Louga',
  ],
  'Mali': [
    'Bamako', 'Sikasso', 'Ségou', 'Koutiala', 'Kayes', 'Mopti', 'Bougouni', 'Niono',
  ],
  'Guinée': [
    'Conakry', 'Nzérékoré', 'Kankan', 'Kindia', 'Siguiri', 'Labé', 'Kissidougou',
    'Boké',
  ],
  'Guinée-Bissau': ['Bissau', 'Bafatá', 'Gabú'],
  'Gambie': ['Banjul', 'Serekunda', 'Brikama'],
  'Sierra Leone': ['Freetown', 'Bo', 'Kenema'],
  'Liberia': ['Monrovia', 'Gbarnga', 'Buchanan'],
  'Mauritanie': ['Nouakchott', 'Nouadhibou', 'Kiffa'],
  'Cap-Vert': ['Praia', 'Mindelo'],
  'Cameroun': [
    'Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Maroua', 'Nkongsamba',
    'Kribi', 'Limbé', 'Bertoua',
  ],
  'Gabon': ['Libreville', 'Port-Gentil', 'Franceville', 'Oyem', 'Moanda', 'Lambaréné'],
  'Congo': ['Brazzaville', 'Pointe-Noire', 'Dolisie'],
  'République démocratique du Congo': ['Kinshasa', 'Lubumbashi', 'Goma', 'Matadi'],
  'Tchad': ['N\'Djaména', 'Moundou', 'Sarh'],
  'République centrafricaine': ['Bangui', 'Bimbo', 'Berbérati'],
  'Guinée équatoriale': ['Malabo', 'Bata'],
  'Autre pays d\'Afrique': [],
}

/** Liste plate des pays, ordonnés par zone (Bénin en premier). */
export const COUNTRIES: string[] = [
  ...SHIPPING_ZONES.map((z) => Object.keys(COUNTRY_ZONE).filter((c) => COUNTRY_ZONE[c] === z.id)),
].flat()

/** Villes d'un pays (liste vide si uniquement un tarif national). */
export function citiesForCountry(country: string): string[] {
  return CITIES_BY_COUNTRY[country] || []
}

/** Normalisation pour la comparaison de villes (accents, casse, ponctuation). */
export function normalizeCity(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Ramène une saisie client au nom canonique de la ville (ex. « abidjan » → « Abidjan »). */
export function canonicalCity(country: string, input: string): string {
  const normalized = normalizeCity(input)
  if (!normalized) return ''
  const found = citiesForCountry(country).find((c) => normalizeCity(c) === normalized)
  return found || input.trim()
}

export const CUSTOM_REQUEST_TYPES = [
  'Bijou personnalisé',
  'Tableau ou portrait',
  'Gravure spéciale',
  'Vêtement ou accessoire',
  'Cadeau événementiel (mariage, naissance…)',
  'Objet d\'art',
  'Autre idée',
]

export const FAQ_ITEMS = [
  {
    q: 'Comment personnaliser un bijou ?',
    a: 'Ouvrez la fiche du bijou qui vous plaît, utilisez le configurateur : saisissez votre prénom, choisissez la police, l\'emplacement et les finitions. L\'aperçu se met à jour en temps réel et le prix est recalculé automatiquement. Vous pouvez ensuite ajouter votre création au panier.',
  },
  {
    q: 'Puis-je envoyer ma propre photographie ?',
    a: 'Oui. Pour les tableaux personnalisés, tasses et certains textiles, le configurateur vous permet d\'importer une photo directement depuis votre téléphone ou votre ordinateur (JPG ou PNG, 5 Mo maximum). Notre artiste l\'utilise comme référence de création.',
  },
  {
    q: 'Comment valider mon aperçu ?',
    a: 'L\'aperçu affiché est une simulation indicative du rendu final. Pour les créations complexes, l\'atelier peut vous envoyer une maquette à valider avant fabrication : votre commande passe alors au statut « Personnalisation à valider » et vous recevez une demande de confirmation.',
  },
  {
    q: 'Quel est le délai de fabrication ?',
    a: 'Chaque produit indique son délai estimé de fabrication (de 2 à 15 jours selon la complexité). Le délai total = fabrication + préparation + transport. Ces délais sont affichés séparément à l\'étape livraison de votre commande.',
  },
  {
    q: 'Livrez-vous dans mon pays ?',
    a: 'Nous livrons au Bénin et expédions dans plusieurs pays d\'Afrique (Togo, Niger, Burkina, Ghana, Nigeria, Côte d\'Ivoire, Sénégal, Mali, Cameroun…). Si votre destination n\'a pas encore de tarif configuré, le site vous propose de demander un devis de livraison.',
  },
  {
    q: 'Comment suivre ma commande ?',
    a: 'Rendez-vous dans « Suivre ma commande » en haut du site, saisissez votre numéro de commande (ex. ALX-260214-A1B2C3) et le téléphone ou l\'e-mail utilisé. La chronologie complète de fabrication et de livraison s\'affiche, avec le numéro de suivi transporteur dès qu\'il est disponible.',
  },
  {
    q: 'Puis-je modifier ma personnalisation après commande ?',
    a: 'Contactez-nous au plus vite, idéalement via WhatsApp ou depuis la page de suivi. Tant que la fabrication n\'a pas commencé, la modification est généralement possible. Une fois la gravure ou l\'impression lancée, la création ne peut plus être modifiée.',
  },
  {
    q: 'Comment demander une création sur mesure ?',
    a: 'Utilisez la page « Créons ensemble votre idée » : décrivez votre projet, votre budget et joignez des photos d\'inspiration. L\'atelier vous répond avec une proposition, un devis et un délai de réalisation. Vous pouvez ensuite accepter le devis pour lancer la commande.',
  },
]
