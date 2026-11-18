# Task 4 — Modules back-office admin (clients, médiathèque, pages, accueil, paiements, utilisateurs, audit, sauvegarde)

Agent : 4-backend-admin-modules. Statut : terminé. Lint : PASS. db:push : OK. Tests curl : OK. UI vérifiée dans navigateur (agent-browser) : OK, aucune erreur console.

## Schéma Prisma (additif uniquement)
- Nouveaux modèles : `Media`, `Page`, `AuditLog`.
- `AdminUser` : + `name` (défaut ""), + `role` (défaut "super_admin").
- `Session` : + `adminUserId` (relation vers AdminUser, onDelete: SetNull) — permet d'exposer `{ username, role }` côté serveur.

## Helpers
- `src/lib/admin-permissions.ts` : `ADMIN_ROLES`, `can(role, section)`, `roleLabel(role)`.
- `src/lib/admin-audit.ts` : `logAudit(actor, action, target, detail?)` — try/catch, ne bloque jamais la requête.
- `src/lib/admin-guard.ts` : `requireAdminSection(section)` (401/403) + `requireAdminAccount()` + `forbidden()`.
- `src/lib/home-settings.ts` : clés `home.hero.*` / `home.show.*` + `buildHomeState` ('0' → false).
- `src/lib/session-server.ts` : `getAdmin()` inclut `adminUser` ; `getAdminAccount()` renvoie `{ id, username, role }` (null si session sans compte rattaché).
- `src/lib/db.ts` : bust de version du singleton Prisma (`PRISMA_SCHEMA_VERSION`) pour que le serveur de dev recharge le client après `db:push`.
- `src/lib/auth-actions.ts` : session admin créée avec `adminUserId` ; audit `login` à la connexion.

## API admin créées/modifiées (session + `can(role, section)` côté serveur, 401/403)
- `stats` (modifié) : + `role`, `username`, `lowStock` (≤5, actifs, 6), `recentCustomers` (5), `latestOrders` (6).
- `clients`, `clients/[id]` : liste paginée + recherche q (nom/email/téléphone), ordersCount/totalSpent hors statut `annulee` ; fiche avec adresses + commandes.
- `media`, `media/[id]` : GET liste, POST upload multipart (mêmes règles que /api/upload : magic bytes, 5 Mo, public/uploads), PATCH (filename/alt), DELETE avec scan d'usage (Product.images, Category.image, Setting.value, CustomRequest.attachments, Page.content, OrderItem.image) → 409 `{ usedIn: string[] }` sauf `?force=1`.
- `pages`, `pages/[id]`, `pages/import` : CRUD + import des 9 pages par défaut (INFO_PAGES de '@/lib/constants' via import dynamique casté, fallback seed local si absent — constants.ts étant modifié par un autre agent en parallèle). Import = création uniquement si slug absent.
- `users`, `users/[id]` : liste sans hash, POST/PUT/DELETE réservés super_admin ; gardefs : identifiant unique, rôle whitelist, mot de passe ≥ 6, pas d'auto-suppression, pas de suppression du dernier super_admin ; suppression révoque les sessions de l'utilisateur.
- `audit` : 200 dernières entrées + filtres actor/action + liste distincte des actions. super_admin uniquement.
- `backup` : dump JSON de toutes les tables, `Content-Disposition: attachment; filename="alixco-backup-YYYY-MM-DD.json"`, mots de passe clients vidés. super_admin uniquement.
- `payments` : GET/PUT (super_admin) — providers stockés dans Setting `payments.mobile_money|bank_transfer|card|cod`, valeur JSON `{ enabled, label, instructions, environment: 'demo', updatedAt }`, whitelist stricte, environment forcé 'demo'.
- `home` : GET/PUT (editeur ou super_admin) — clés whitelistées home.hero.* (15) et home.show.* (10, '1'/'0').
- `search` : grouped results (5 max par groupe), groupes filtrés par rôle.
- Routes admin existantes (products, categories, orders, custom-requests, promos, reviews, testimonials, newsletter, shipping-rates, settings + [id]) : ajout de `requireAdminSection(...)` — permissions réellement appliquées côté backend.

## API publiques
- `pages/[slug]` : GET page publiée ou 404 `Page introuvable`.
- `settings` (modifié) : + `home { hero, show }` (hero = chaînes brutes '' si absentes ; show = false uniquement si '0') ; aucun `payments.*` exposé (vérifié par test).

## UI admin (français, sonner, style existant)
- Nouveaux : `admin-clients.tsx`, `admin-media.tsx`, `admin-pages.tsx`, `admin-home.tsx`, `admin-payments.tsx`, `admin-users.tsx`, `admin-audit.tsx`.
- `admin-settings.tsx` : carte « Sauvegarde & données » (super_admin, prop `role`) + téléchargement JSON blob.
- `admin-view.tsx` : TabKey/NAV_ITEMS étendus (sections mappées sur `can()`), nav filtrée par rôle, recherche globale avec dropdown, cloche notifications (Popover), menu profil (DropdownMenu), garde d'onglet dérivée (`effectiveTab`), nouveaux modules avec PageHeader.

## Points connus / limites
- `INFO_PAGES` n'existait pas encore dans `src/lib/constants.ts` (modifiable uniquement par l'agent des vues) : l'import utilise un cast dynamique + 9 pages de repli locales (a-propos, cgv, mentions-legales, confidentialite, livraison-retours, entretien, guide-tailles, faq, contact). Dès que INFO_PAGES sera ajouté, l'import l'utilisera automatiquement.
- `shipping` mappé sur la section `settings` (aucun rôle métier ne le liste dans le spec) → visible du super_admin uniquement.
- L'onglet « Réglages » (et donc Livraison/Sauvegarde) reste super_admin ; le mot de passe de la route `/api/admin/password` inchangé (hors périmètre).
- Le serveur de dev a été relancé (même commande, même port 3000) après `db:push` pour recharger le client Prisma régénéré — le serveur historique gardait l'ancien schéma en mémoire.
