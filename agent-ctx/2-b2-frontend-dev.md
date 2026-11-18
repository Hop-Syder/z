# TASK 2-b2 — Vues frontend (suivi, compte, sur mesure, info)

**Agent :** frontend-dev (boutique « Alixco Luxe »)
**Statut :** Terminé

## Périmètre — 4 fichiers écrits (aucun autre fichier du projet modifié)

1. `src/components/views/track-view.tsx` — `TrackView({ initialNumber })`
2. `src/components/views/account-view.tsx` — `AccountView()`
3. `src/components/views/custom-request-view.tsx` — `CustomRequestView()`
4. `src/components/views/info-view.tsx` — `InfoView({ slug })`

## Choix d'implémentation notables

### Commun
- `'use client'` en tête, fetch 100 % via `api.*` (chemins relatifs), erreurs `ApiError` → toast sonner + message inline (`Alert` destructif), `<Toaster position="top-center" />` local (pattern des autres vues).
- Aucun setState synchronique dans les `useEffect` : tout dans `.then()/.catch()/.finally()` ; `localStorage` lu uniquement côté client (track : mémorisation du contact dans `alixco_last_order`, recherche auto silencieuse si `initialNumber` fourni) ; resynchronisation d'état selon prop via le pattern officiel « ajustement pendant le rendu » dans TrackView.
- Apostrophes `&apos;` dans les nœuds texte JSX ; brutes uniquement dans chaînes/attributs JS. Aucun emoji, pas de bleu/indigo, palette orange/noir/ivoire/sable/doré + emerald/amber/red fonctionnels. Boutons principaux `h-11`/`h-12`. `next/image` (fill + sizes + alt). `custom-scrollbar` sur les zones scrollables.

### TrackView
- Formulaire centré `max-w-xl` (numéro prérempli depuis `initialNumber`, placeholder ALX-260214-A1B2C3, contact téléphone/e-mail) → `GET /api/orders/track?number=&contact=` (params encodés).
- Résultat : en-tête (numéro `font-display`, date, StatusBadge + badge paiement `PAYMENT_STATUS`), encarts « Action attendue » (paiement_attente), « Maquette à valider » (attente_validation_client / personnalisation_a_valider), « Numéro de suivi transporteur » (border-gold), tuiles délais (fabrication / transport `delayLabel` / total estimé = fabrication + 2 j préparation + transport), articles avec `CustomizationSummary` + décomposition prix unitaire, adresse complète + mode de livraison `DELIVERY_MODES` + mode de paiement `PAYMENT_METHODS`, totaux détaillés (sous-total / personnalisation / remise+code promo / livraison / total), `OrderTimeline`, contact WhatsApp (`wa.me`, message avec numéro) sinon `mailto:` sujet « Suivi commande {number} ».

### AccountView
- `GET /api/auth/me` au montage (401 → account null). Non connecté → Tabs Connexion/Inscription (validation client : e-mail format, mot de passe ≥ 6, confirmation) → toast + refetch.
- Connecté : « Bonjour, {name} » + Déconnexion (`POST /api/auth/logout` → retour login) + 5 onglets :
  - Mes commandes : cards (numéro, date, total, statut, paiement) → Dialog `sm:max-w-2xl` scrollable (articles + CustomizationSummary, délais, adresse, totaux, OrderTimeline) ; bouton « Suivre » → `/suivi?number=` ; au chargement du dialog `GET /api/products?limit=48` → map productId→slug → lien « Re-commander » par article (masqué si slug absent).
  - Favoris : `useFavorites` (gated `useHydrated`, fetch dérivé sur `favorites.length`, filtrage `useMemo`) → mini-cards (image, nom, prix, lien fiche, bouton cœur pour retirer) ; vide → « Aucun favori pour l'instant — explorez le catalogue. »
  - Adresses : liste + suppression `DELETE /api/account/addresses?id=` + refetch ; Dialog d'ajout (label, pays Select COUNTRIES, ville, commune, quartier, rue, instructions) → `POST` + toast + refetch.
  - Sur mesure : cards (type, description, budget, date souhaitée, statut `CUSTOM_REQUEST_STATUS`, référence + date) ; si `devis_envoye` && `quotePrice > 0` → encart doré (border-gold bg-accent) avec `quoteMessage`, devis `formatXOF`, délai, bouton « Accepter le devis » → `toast.success("Devis accepté ! Contactez l'atelier pour finaliser la commande.")` + mention honnête « La commande sera créée par l'atelier lors de la confirmation » (aucun PUT fictif ; état local `acceptedIds` pour éviter le double-clic).
  - Sécurité : changement de mot de passe (validation client : longueur ≥ 6 + confirmation) → `POST /api/account/password` ; encart notifications honnête (Bell).

### CustomRequestView
- Hero noir/ivoire (overline dorée, H1 « Créons ensemble votre idée », paragraphe) + 3 étapes en cartes icônes.
- Formulaire `max-w-2xl` : nom/téléphone/e-mail (format), type Select `CUSTOM_REQUEST_TYPES`, description min 20 avec compteur vivant, budget Select (5 fourchettes), dimensions, date (input date), inspiration = liens (ajout/retirer, validation http(s), Enter géré) + import fichiers (multiple, 6 max, POST `/api/upload` chacun via `Promise.all`, vignettes supprimables, limite 5 Mo gérée serveur).
- Préremplissage nom/téléphone/e-mail depuis `/api/auth/me` sans écraser la saisie. Soumission `POST /api/custom-requests` (inspiration = liens join ', ', attachments = fichiers) → écran succès : CheckCircle2, référence = id en encart pointillé bord doré + bouton copier (clipboard + toast), message serveur, boutons « Retour à la boutique » / « Suivre » / « Nous contacter ».

### InfoView
- Bandeau noir (fil d'ariane « Accueil / {titre} », overline dorée, titre `font-display`) + Card contenu `max-w-3xl mx-auto p-6 sm:p-8` + CTA contextuels. `GET /api/settings` au montage (coordonnées, seuil livraison offerte, réseaux).
- 9 pages complètes (a-propos avec image `/images/atelier.jpg`, valeurs, signature, lien Facebook ; contact avec coordonnées cliquables tel:/mailto:/wa.me/Facebook/Instagram + formulaire → POST `/api/custom-requests` type « Demande d'information » ; faq Accordion FAQ_ITEMS + encart contact ; livraison honnête (tarifs réels configurés, délais fabrication + préparation 1-2 j + transport, seuil `freeShippingThreshold` si > 0, devis si destination non configurée) ; retours (standards 7 jours vs personnalisées, procédure, remboursement 7-14 j) ; cgv (9 sections avec renvois) ; confidentialité (7 sections) ; entretien (6 Cards matières) ; personnalisation (5 étapes + encart honnête sur l'aperçu + CTA `/catalogue?custom=1` et `/sur-mesure`)) ; slug inconnu → EmptyState + liste des pages.

## Vérifications effectuées
- Transpilation TSX (Bun.Transpiler) OK sur les 4 fichiers ; typecheck TypeScript strict ciblé (tsc -p temporaire, noEmit, uniquement ces 4 fichiers + leur graphe d'imports) : 0 erreur — correction d'une regex sous-terminée détectée au passage (`EMAIL_RE` account-view).
- Vérification automatisée : aucun import inutilisé (69/56/41/37 identifiants), aucun motif bleu/indigo, aucun emoji, `'use client'` en tête, aucune URL absolue.
- dev.log : compiles « ✓ » et `GET / 200` après écriture. `bun run dev/lint/build` non lancés (consigne).

## Incertitudes / points à suivre
1. **Incohérence spec ↔ serveur** : la consigne demande « message requis min 10 caractères » sur le formulaire de contact, mais `POST /api/custom-requests` exige une description ≥ 20 caractères (400 « Champs manquants : Description du projet (20 caractères minimum) »). J'ai appliqué la validation client à 10 caractères comme demandé ; un message de 10 à 19 caractères déclenche donc l'erreur serveur affichée inline + toast (chemin d'erreur propre). À arbitrer par le coordinateur (aligner la spec ou le serveur).
2. **Champ `inspiration` vs `attachments`** : les liens d'inspiration sont envoyés dans `inspiration` (string, join « , ») et les fichiers importés dans `attachments` (max 6, slice serveur) — le contrat ne précisait pas la répartition.
3. **« Personnaliser à nouveau »** interprété comme lien « Re-commander » par article (productId→slug via `/api/products?limit=48`, masqué si absent) + bouton « Suivre » en pied de dialog, conformément à la description.
4. `next/image` sur `/uploads/…` et `/images/atelier.jpg` (chemins locaux) — aucune config distante requise ; si l'image atelier n'existe pas encore, fond `bg-secondary` de repli.
5. Toast succès devis : aucune persistance côté serveur (pas de faux statut) — après rechargement, le statut reste « devis_envoye » ; le suivi réel dépend de l'admin.
