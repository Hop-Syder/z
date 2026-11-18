# 2-b1 — Frontend : panier, tunnel de commande, confirmation

Agent : frontend-dev (Z.ai Code)
Statut : terminé
Périmètre : STRICTEMENT 3 fichiers de vues (aucun autre fichier du projet modifié).

## Fichiers écrits

1. `src/components/views/cart-view.tsx` — `CartView()`
2. `src/components/views/checkout-view.tsx` — `CheckoutView()`
3. `src/components/views/confirmation-view.tsx` — `ConfirmationView({ orderNumber })`

## Points clés d'implémentation

- CartView : hydratation via `useHydrated()` (Skeleton avant montage), EmptyState (ShoppingBag → /catalogue), par article : Image next/image (fill, 80/96px), lien produit, couleur, CustomizationSummary (labels variantes/options), note, lignes prix (base × qté / personnalisation × qté / sous-total ligne), contrôles quantité (− + Input w-14, clamp store 1..99), « Modifier les options » avec toast.info, suppression Trash2. Résumé sticky `lg:top-24` : sous-total articles / personnalisation / TOTAL ESTIMÉ + CTA /commande et /catalogue.
- CheckoutView : tunnel 4 étapes, stepper cliquable en retour uniquement (étapes validées), ligne de progression orange. Quote systématique via POST /api/orders/quote (montage, passage à l'étape 3, changement pays/ville pendant l'étape 3 avec reset du tarif, application promo — le code promo envoyé est `appliedPromo`, validé par /api/promo/validate avec `quote.totals.subtotal`). Alertes : destructive « Complétez la personnalisation » avec lien Corriger ; ambre « livraison à organiser » → /sur-mesure. Étape 1 : invité / connexion+inscription (/api/auth/login|register puis /api/auth/me), préremplissage depuis /api/auth/me et localStorage `alixco_last_order` (contact e-mail ou téléphone). Étape 2 : pays (COUNTRIES), ville/quartier/rue requis, validation toast avec liste des champs manquants, adresses enregistrées « Utiliser ». Étape 3 : RadioGroup options (mode DELIVERY_MODES + transporteur + prix / « Gratuit »/« Offerte » + delayLabel), bloc délais (fabrication + préparation 1–2 j + transport + total « environ X à Y jours (estimé) »). Étape 4 : mobile_money toujours, bank_transfer si `settings.bankTransferInfo`, card grisée « Solution de paiement en cours d'activation » si `!cardsEnabled`, cod si `codEnabled`, encart transparence « Paiement en attente ». Récap sticky (items, sous-total articles = subtotal − customizationTotal, personnalisation, remise verte + code, livraison « à choisir », TOTAL text-primary, promo Input+Appliquer). Submit POST /api/orders (deliveryMode = mode de l'option choisie) → clear panier, localStorage `alixco_last_order` {number, contact}, toast, hash `/confirmation/{number}`.
- ConfirmationView : au montage lit `alixco_last_order` → GET /api/orders/track?number&contact ; sinon carte de saisie contact (toast + erreur inline). Encart pointillé numéro font-display + copie clipboard, badge PAYMENT_STATUS (jamais « payée »), articles + CustomizationSummary, adresse complète, mode/délais (fabrication X jours, transport delayLabel), montants (dont remise), instructions de paiement selon method (settings.mobileMoneyInfo/bankTransferInfo), boutons Suivi (/suivi?number=), WhatsApp wa.me (message « Bonjour, je viens de passer la commande {number} ») sinon /info/contact, retour boutique /, encart suivi/espace client.

## Découvertes utiles pour les autres agents

- `QuoteResponse` de `src/lib/types.ts` ne déclare PAS `freeShippingApplied` ni `shippingMessage` (l'API les renvoie pourtant) → type local `QuoteResponseFull = QuoteResponse & { freeShippingApplied?: boolean; shippingMessage?: string }` dans checkout-view. Si quelqu'un touche à types.ts, il peut les ajouter officiellement.
- Le Toaster global du layout est celui de radix (ui/toaster), PAS sonner → chaque vue rend `<Toaster position="top-center" />` de `@/components/ui/sonner` dans chaque branche de rendu (convention respectée aussi par track-view/account-view).
- ESLint : la plupart des règles strictes sont désactivées (eslint.config.mjs) mais les conventions demandées ont été respectées quand même (&apos; en JSX, pas de setState synchronique direct dans les useEffect — via Promise.resolve().then/.then, useHydrated pour localStorage, fetch relatifs uniquement via api.*, pas de bleu/indigo, pas d'emoji).
- `tsc --noEmit` : zéro erreur sur ces 3 fichiers (vérification lancée une fois, sans build/lint/dev).

## Incertitudes / à vérifier par l'intégrateur

- Le stepper n'est cliquable qu'en retour (étapes < courante), conformément au cahier des charges.
- Si l'admin désactive un moyen de paiement après sélection, le chargement des settings ramène `mobile_money` (seul cas ambigu : `card`).
- Route /suivi : le lien passe `?number=…` (page.tsx passe `initialNumber` à TrackView — compatibilité OK).
