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

export const COUNTRIES = [
  'Bénin', 'Togo', 'Niger', 'Burkina Faso', 'Ghana', 'Nigeria', 'Côte d\'Ivoire',
  'Sénégal', 'Mali', 'Cameroun', 'Guinée', 'Gabon', 'Autre pays d\'Afrique',
]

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
