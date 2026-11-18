# TASK 2-a — Vues frontend (home, catalogue, produit)

**Agent :** frontend-dev (boutique « Alixco Luxe »)
**Statut :** Terminé

## Fichiers écrits (uniquement les 3 vues demandées)

1. `src/components/views/home-view.tsx` — `HomeView()` sans prop
2. `src/components/views/catalog-view.tsx` — `CatalogView({ query?, categorySlug? })`
3. `src/components/views/product-view.tsx` — `ProductView({ slug })`

Aucun autre fichier du projet n'a été modifié (hors ce registre agent-ctx).

## Choix d'implémentation notables

### Commun
- `'use client'` en tête, fetch exclusivement via `api.get/post` (chemins relatifs), gestion d'erreur `ApiError` + `toast` (sonner) + bouton « Réessayer » (reloadKey).
- Aucun `setState` synchrone dans le corps d'un `useEffect` : le chargement est **dérivé** (catalogue : `appliedKey !== requestKey`) ou mis à jour uniquement dans `.then()/.catch()` ; les resynchronisations de state selon les props (slug / query) utilisent le pattern officiel « ajustement d'état pendant le rendu » (`if (lastSlug !== slug) …`).
- Apostrophes : `&apos;` dans les nœuds texte JSX ; apostrophes brutes uniquement dans attributs et chaînes JS (échappées ou double-quotes).
- Palette orange/noir/ivoire/sable/doré uniquement, `font-display`, overlines `tracking-[0.2em]`, boutons ≥ 44px (`h-11`/`h-12`), grilles 2 → 3 → 4 colonnes, `next/image` avec `fill` + `sizes` + alt descriptifs, sections sémantiques.
- framer-motion : `FadeIn` très léger (opacity + translateY 12px, 0.4s, once) sur la home uniquement.

### HomeView
- Les 12 sections demandées dans l'ordre, données `GET /api/home`, hero statique rendu immédiatement, skeleton pendant le chargement, sections masquées si listes vides, badge « Données de démonstration » si `settings.demoData`.
- Galerie mosaïque (1er visuel `md:col-span-2 md:row-span-2`), chaque vignette → `#/produit/{slug}`.
- Section personnalisation sur `bg-noir` avec accents dorés, CTA vers `/categorie/bijoux` et `/sur-mesure`.
- Réutilisation de `ProductCard`, `SectionTitle`, `StarRating`, `NewsletterForm(light={false})`.

### CatalogView
- `query` re-parsée à chaque render (`useMemo`), refetch à chaque changement de `query`/`categorySlug`.
- Filtres : recherche texte + prix min/max (soumission formulaire → hash), catégorie (Select → navigue vers `/categorie/{slug}`), disponibilité, personnalisable uniquement (immédiats), tri, compteur de filtres actifs, réinitialisation.
- `applyParams()` reconstruit le hash `#/catalogue?…` ou `#/categorie/{slug}?…` (window.location.hash), reset de `page` sauf pagination.
- En-tête catégorie (nom + description + fil d'Ariane) via `/api/categories`.
- Grille 2/3/4 + pagination « Page X sur Y », skeleton 8 cartes, `EmptyState` si 0 résultat.

### ProductView
- Galerie : image principale + vignettes + Dialog zoom plein écran + badges (Nouveauté / Meilleure vente / Personnalisable).
- Configurateur : variantes (Select, `required !== false` = requis), tous types d'options (text/textarea/date/number avec compteur maxLength, select/symbol/color avec supplément « + X FCFA », upload avec POST `/api/upload`, drag & drop, vignette + remplacer), badge « Obligatoire », bordures rouges via map `missing` (clés `v_…` pour variantes).
- Aperçu temps réel : premier groupe `showPreview` (text/textarea) superposé sur `images[0]`, police via groupe select « police » → `fontFamilyFor`, couleur via `previewDefaults.color` (fallback `#C9A227`), `textShadow`, `clamp(18px, 4vw, 32px)` + encart d'avertissement obligatoire.
- Prix temps réel : `computeCustomizationUnitPrice` + `computeVariantUnitPrice`, récapitulatif (base / options / variantes si > 0 / total unitaire / quantité −+ / total ligne).
- Ajout panier : validations (`validateVariantSelections`, `validateOptionAnswers`), toast première erreur + champs manquants en rouge, `useCart().add(...)` avec `variantLabels`/`optionLabels` (id → libellé) et `customizationUnitPrice = options + variantes` (pour que les totaux panier restent justes), puis `window.location.hash = '/panier'`.
- `custom_only` → bouton « Demander un devis » vers `/sur-mesure` ; WhatsApp (`wa.me`, message prérempli) si `settings.whatsappNumber`, sinon lien `/info/contact` ; bouton Partager (clipboard + toast).
- Avis : liste + Dialog (nom, note 1-5, texte) → `POST /api/reviews`, toast du message serveur ; 404 → `EmptyState` « Produit introuvable ».

## Points d'incertitude
- Les images statiques (`/images/hero.jpg`, `atelier`, `savoir-faire`, `livraison`) n'existaient pas encore dans `public/images` au moment du codage — elles semblent générées en parallèle par un autre agent (cf. `images.log`) ; les vues les référencent avec fond `bg-noir`/`bg-secondary` de repli.
- `customizationUnitPrice` du `CartItem` inclut les suppléments de variantes (le type n'a pas de champ dédié) — le panier/checkout calcule `basePrice + customizationUnitPrice` ; à confirmer avec l'agent panier (cohérent avec `store.subtotal()`).
- `page` affiché provient de la réponse API (pas du hash) ; si un `page` hors bornes est dans l'URL, le serveur renvoie ce numéro sans clamp (edge case mineur).
- Vérification faite : transpilation TSX OK des 3 fichiers (Bun.Transpiler) ; `bun run lint` volontairement non lancé (consigne).
