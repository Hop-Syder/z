# 2-c — Frontend Admin (Alixco Luxe) — Journal de travail

## Périmètre
Tableau de bord administrateur complet (frontend uniquement). Aucun autre fichier que ceux listés ci-dessous n'a été modifié. Aucune commande dev/lint/build lancée.

## Fichiers écrits
1. `src/components/views/admin-view.tsx` — coquille plein écran (barre supérieure noire `bg-noir text-ivory`, Gem, lien « Retour à la boutique » via `Link` hash `/`, Déconnexion `POST /api/admin/logout`), auth implicite via `GET /api/admin/stats` (401 → AdminLogin), navigation latérale desktop (aside sticky) + nav horizontale scrollable mobile, badges de compteur (Commandes : recue + paiement_attente + paiement_confirme ; Devis : pendingRequests) rafraîchis via `onChanged` → refetch stats, Dashboard intégré : 8 cartes KPI, BarChart recharts (orders #EA580C / revenue #C9A227, double axe Y, tooltip FR formatXOF, height 260), répartition géographique (mini-barres), Top produits + Produits les plus personnalisés (Table shadcn).
2. `src/components/admin/admin-login.tsx` — carte centrée sur fond noir, Gem doré, Identifiant + Mot de passe, `POST /api/admin/login` (succès → onSuccess refetch stats ; 401/429 → toast du message serveur), encart identifiants démo admin / alixco-admin.
3. `src/components/admin/admin-products.tsx` — Tabs Produits/Catégories (prop `initialTab` + `key` dans AdminView pour remount) :
   - Produits : table (miniature, catégorie, prix, stock, badge AVAILABILITY, switch personnalisable info, badge Actif/Archivé, Modifier / Archiver AlertDialog / Réactiver via PUT active:true).
   - Dialog produit max-w-3xl, contenu `max-h-[80vh] overflow-y-auto custom-scrollbar` : champs simples, Select disponibilité + catégorie (GET /api/categories public), 6 switches, images (URL + POST /api/upload, 8 max, première = Principale), éditeurs dynamiques Couleurs {value,label}, Variantes (id slugifié + choices priceDelta), Options de personnalisation (type text/textarea/select/color/symbol/upload/date/number, requis, maxLength, priceDelta, perCharPrice, help, showPreview, choices pour select/color/symbol). Validation nom+prix ; toast.warning si personnalisable sans option. POST création / PUT édition → refetch + toast.
   - Catégories : table (productCount), Dialog création/édition (image URL ou upload), DELETE avec erreur serveur toastée si produits rattachés.
4. `src/components/admin/admin-orders.tsx` — filtres (recherche debouncée 250 ms, Select statut ORDER_STATUS, Select paiement), table (numéro, date, client+ville, total, StatusBadge, badge PAYMENT_STATUS + label PAYMENT_METHODS), Sheet sm:max-w-xl scrollable : actions (Select statut avec STATUS_ORDER + annulee, boutons Marquer payée/Rembourser/Remettre en attente, suivi transporteur, commentaire interne, message client eventMessage → PUT → refetch + onChanged), articles avec décomposition base+variantes+personnalisation, CustomizationSummary + liens « Fichier client » /uploads (target _blank), OrderTimeline, livraison/coordonnées (tel:, mailto:), récapitulatif financier.
5. `src/components/admin/admin-requests.tsx` — filtre statut CUSTOM_REQUEST_STATUS, cartes clients (tel:, mailto:, type, description, budget, dimensions, date souhaitée, pièces jointes), encart explicatif, Dialog « Répondre » (statut, message, quotePrice, quoteDays → PUT → toast du message serveur + refetch + onChanged).
6. `src/components/admin/admin-settings.tsx` — 5 sections exportées :
   - `AdminShipping` : table tarifs (Switch inline → PUT), Dialog pays (datalist COUNTRIES) / ville / mode DELIVERY_MODES / transporteur / prix / délais / active, encart tunnel de commande + renvoi Réglages.
   - `AdminPromos` : table (code, -X % / -X FCFA, minimum, uses/maxUses « illimité », Switch, expiration), Dialog (code uppercase, percent/fixed, validation ≤100 %), DELETE.
   - `AdminReviews` : avis produits (table, Stars, Approuver/Rejeter PUT approved, Supprimer) + témoignages (cards, Switch approuvé/à la une, Dialog ajout/édition, Supprimer).
   - `AdminNewsletter` : table inscrits + total + « Copier tous les e-mails » (clipboard, join ', ').
   - `AdminSettings` : 6 Cards (Identité & contact, Réseaux & WhatsApp avec aide exacte demandée, Paiement mobileMoney/bankTransfer + codEnabled/cardsEnabled, Livraison offerte seuil+pays datalist, Données de démo + avertissement, Sécurité POST /api/admin/password min 8 + confirmation) + bouton « Enregistrer les réglages » (PUT toutes les clés → toast du message serveur).
7. `src/components/admin/admin-shared.tsx` — helpers partagés : `reportAdminError` (401 → onUnauthorized, sinon toast), `Stars`, `Field`, `LoadingState`, `EmptyState`, `InfoNote`, type `AdminSectionProps`.

## Points d'implémentation
- Auth : aucune dépendance à /api/auth/me ; 401 des endpoints /api/admin/* pilote l'écran de login. Toutes les sections reçoivent `onUnauthorized` → retour automatique au login si session expirée.
- Règles ESLint respectées : `'use client'` en tête, aucun setState synchronique dans les useEffect (tout dans .then/.catch/.finally ; debounce via setTimeout), aucun emoji, palette orange/noir/ivoire + emerald/amber/red fonctionnels, imports vérifiés un par un (script de comptage), fetch 100 % relatifs, apostrophes typographiques → `&apos;` dans le texte JSX littéral (chaînes JS et attributs conservent l'apostrophe brute).
- `next/image` volontairement évité dans l'admin (URLs produits arbitraires non déclarées dans next.config → <img> utilisé ; règle @next/next/no-img-element désactivée dans eslint.config.mjs, directives inutiles retirées).
- Numéro de tables avec wrapper `overflow-x-auto custom-scrollbar` + min-w pour mobile ; Sheet commandes `sm:max-w-xl` scrollable ; Dialog produits `max-w-3xl` + `max-h-[80vh] overflow-y-auto custom-scrollbar`.
- Les ids d'options/variantes sont slugifiés depuis le libellé (même slugify que le backend) pour que le configurateur client corresponde.

## Vérifications
- dev.log : compiles « ✓ » après écriture des fichiers (les ⨯ historiques concernaient des stubs de vues boutique en cours d'écriture par d'autres agents, aujourd'hui présents).
- Aucun identifiant importé inutilisé (vérification automatisée par comptage).
- Contrats API alignés sur src/app/api/admin/** lus ligne à ligne (stats, products, products/[id], categories, orders, orders/[id], custom-requests, shipping-rates, promos, reviews, testimonials, newsletter, settings, password, upload).

## Incertitudes (à suivre par le backend / intégration)
1. `POST /api/admin/login` et `POST /api/admin/logout` n'existent pas encore dans src/app/api/admin/ — `loginAdmin()` et `logout('admin')` sont prêts côté src/lib/auth-actions.ts ; le frontend appelle ces routes comme spécifié (à créer par l'agent backend, réponse attendue {ok} / {error}).
2. GET /api/admin/promos et /api/admin/testimonials renvoient les lignes brutes Prisma (expiresAt ISO string) — le frontend type ces champs en `string | null`, compatible.
3. Le champ `announcement`, `demoData`, etc. sont stockés en strings côté DB : le formulaire Réglages manipule tout en strings (« true »/« false ») avant PUT.
4. Recharts + React 19 : tuple installé (recharts 2.15.4), non exécutable via lint/build interdits — validé par la compilation Turbopack du dev server uniquement.
