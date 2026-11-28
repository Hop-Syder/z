<!--
  @author @hopsyder
  @organization Nexus Partners
  @description Mémoire projet DEXTY v2.2 — Alixco Luxe
  @created 2026-11-28
  @site nexus-partners.xyz
-->

# DEXTY — Mémoire projet : Alixco Luxe

> Maintenu par DEXTY — les corrections manuelles de l'utilisateur sont prioritaires.
> — Dernière synchronisation : 2026-11-28
> — Empreintes (SHA-256) :
>   - `package.json` : `a1f83038b2972bd48dedb2e6e37e188517e99212b1037d8f063bbcf4cd0189c7`
>   - `prisma/schema.prisma` : `fe65dceaf693154439f4d2878ad4ac3c5d89ced1b441c63298bca38ba03e3b40`
>   - `next.config.ts` : `72c13f803813e3b04b5527377c7250691afa177172cc30a9d1c3f612b99e73c5`
>   - `docker-compose.yml` : `4f1ab3e4f549fcdb7fa00e68da64aadb6cd58aed2d8513e4407fbfc17a969ce8`
>   - `Dockerfile` : `88593a1bfead231316937469a09043a7e1ad4208aa5c70464e06cb91d935a59f`
>   - `tsconfig.json` : `5627b3f441adc62af9e6420045fa0452d7c02bfcea664ec5758db46504631609`

```yaml
task_context:
  previous:
    id: hero-section1-layout-and-restart
    status: done
    result: >
      Suppression des références Z.ai et traduction CJK→FR, durcissement sécurité
      (suppression Caddyfile/XTransformPort, .zscripts, protection backup/media/password/internalNotes),
      migration SQLite→PostgreSQL sous Docker (19 tables + seed), config Render/Vercel,
      refonte section 1 HeroCarousel alignée sur max-w-7xl avec pagination épurée.
    files_changed:
      - .env
      - .gitignore
      - package.json
      - next.config.ts
      - prisma/schema.prisma
      - Dockerfile
      - docker-compose.yml
      - .dockerignore
      - render.yaml
      - vercel.json
      - .env.example
      - src/lib/db.ts
      - src/lib/auth-actions.ts
      - src/lib/i18n.ts
      - src/app/globals.css
      - src/components/shop/hero-carousel.tsx
      - src/components/admin/admin-settings.tsx
      - src/app/api/admin/audit/route.ts
      - src/app/api/admin/backup/route.ts
      - src/app/api/admin/clients/route.ts
      - src/app/api/admin/media/[id]/route.ts
      - src/app/api/admin/orders/route.ts
      - src/app/api/admin/password/route.ts
      - src/app/api/admin/search/route.ts
      - src/app/api/auth/me/route.ts
      - src/app/api/orders/track/route.ts
      - src/app/api/products/route.ts
    important_decisions:
      - Base PostgreSQL 16 Docker (conteneur alixco-postgres, port 5432) avec Prisma 6.19.2
      - Next.js output conditionnel (standalone hors Vercel, standard sur Vercel)
      - Pagination section 1 ultra-épurée luxe alignée dans max-w-7xl px-4

  current:
    id: activate-project-skills
    objective: Activer les skills spécialisés du projet via .agents/skills.json et initialiser .dexty/
    branch: main
    status: in_progress
    files_in_scope:
      - .agents/skills.json
      - .dexty/skills.md
      - .dexty/temp-memory-projet.md
      - .gitignore
    constraints:
      - Ne jamais charger plus de 12 skills en registre projet (3 simple / 5 complexe par tâche)
      - Vérifier existence réelle de chaque SKILL.md sur disque

  future:
    known_tasks:
      - id: fix-preexisting-tsc-errors
        objective: Corriger les 5 erreurs TypeScript préexistantes (quote, orders, track, home-view) et retirer ignoreBuildErrors si souhaité
        dependency: null
        status: pending

  cross_branch:
    inspected_branches: [main]
    relevant_changes: []
    conflicts: []
    decisions_found: []

  temporary_memory:
    facts:
      - Serveur dev Next.js actif sur http://localhost:3000 et PostgreSQL Docker alixco-postgres healthy sur :5432
      - 19 tables PostgreSQL synchronisées et seedées (14 produits, 9 catégories, 98 tarifs, 4 témoignages)
    decisions:
      - 8 skills spécialisés de skills-system activés via .agents/skills.json + 4 globaux dans ~/.gemini/config/skills/
    discoveries:
      - dexty.policy.yaml référence /mnt/c/Users/daoud/Pictures/skills/skills-system/ tandis que GEMINI.md pointe vers /home/dexty/.gemini/antigravity-ide/skills/skills-system/
    blockers: []
    pending_actions: []
```

## État courant

- **Nom / type** : Alixco Luxe — Boutique e-commerce artisanale & personnalisation (Bénin / Afrique)
- **Frontend** : Next.js 16.1.3 (App Router, `useHashRoute`), React 19, TypeScript 5, Tailwind CSS v4, shadcn/ui, Framer Motion, Embla Carousel — *VERIFIED*
- **Backend** : Routes API Next.js (`src/app/api/**`), validation Zod, upload images local (`public/uploads`) — *VERIFIED*
- **BDD / ORM** : PostgreSQL 16 (Docker `alixco-postgres`) + Prisma Client (`prisma/schema.prisma`, 19 modèles, champs listes/config en JSON `String`) — *VERIFIED*
- **Auth** : Sessions cookie `httpOnly` (`alixco_session`, `alixco_admin`), hash `scrypt`, RBAC admin (`super_admin`, `catalogue`, `commandes`, `production`, `editeur`) — *VERIFIED*
- **DevOps / hébergement** : Docker (`Dockerfile`, `docker-compose.yml`), Render (`render.yaml`), Vercel (`vercel.json`) — *VERIFIED*
- **Tests / Qualité** : ESLint 9 (`./node_modules/.bin/eslint`) — *VERIFIED*

## Skill registry (12 max)

Voir [skills.md](.dexty/skills.md) :
`nextjs-best-practices`, `nextjs-app-router-patterns`, `react-best-practices`, `frontend-design`, `ui-ux-pro-max`, `senior-frontend`, `tailwind-design-system`, `prisma-expert`, `postgresql`, `auth-implementation-patterns`, `docker-expert`, `vercel-deployment`.

## Contraintes

- Ne jamais exporter `Session.id` dans `/api/admin/backup` ni `internalNotes` dans les DTO publics/client.
- Conserver `mode: 'insensitive'` sur les filtres `contains` Prisma pour PostgreSQL.
- Sous `next.config.ts`, `output` doit rester conditionnel (`process.env.VERCEL ? undefined : "standalone"`).
- En environnement serverless Vercel, les fichiers `/public/uploads` ne persistent pas entre redéploiements sans stockage objet externe.

## Known issues

- `tsc --noEmit` signale 5 erreurs TypeScript préexistantes dans `src/app/api/orders/quote/route.ts:124`, `src/app/api/orders/route.ts:122,238`, `src/app/api/orders/track/route.ts:54` et `src/components/views/home-view.tsx:271` (masquées au build par `ignoreBuildErrors: true`).
- `docker compose build app` en local peut échouer sur résolution DNS interne Alpine (`EAI_AGAIN binaries.prisma.sh`) sans `--network=host`.
- `node_modules` : si réinstallé, `bun install` met à jour `bun.lock`.
