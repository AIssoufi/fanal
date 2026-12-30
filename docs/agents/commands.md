# Commandes (à tenir à jour ici ; détail dans `docs/commands.md`)

```
nvm install && nvm use   # Node 26
npm install --global "$(node -p 'require("./package.json").packageManager')"   # pnpm 9.15
pnpm install
pnpm dev              # scripts dev de tous les paquets en parallèle : web (5173), storybook (6006)
pnpm test             # vitest sur tous les paquets (vitest.config.ts racine, projets)
pnpm e2e              # vide la base fanal_e2e, y écrit la démo, API (8010), build web, vite preview (4180), parcours Playwright de apps/web/e2e ; Chromium : pnpm e2e:install ; base : docker compose up -d db ; en local, une spec seule : pnpm e2e e2e/<spec>.spec.ts (étape 4 de `docs/agents/ticket-workflow.md`)
pnpm lint && pnpm typecheck   # eslint + prettier --check ; tsc strict racine et paquets
pnpm format           # prettier --write
pnpm --filter @fanal/tokens generate   # régénère packages/tokens/src/generated/tokens.ts (commité) depuis tokens.json
pnpm packages:check   # emballe @fanal/tokens et @fanal/ui comme npm les recevrait, puis les installe dans une appli hors du monorepo qui vérifie ses types et se construit (registre npm requis, job Packages de la CI) ; --registry : vérifie les versions publiées depuis npm (signatures, provenance) ; build publié d'un paquet : pnpm --filter <paquet> build:package ; publication par le workflow Release Please (pnpm packages:publish, docs/ci.md « npm packages »)
pnpm api:dev          # = cd apps/api && uv run fastapi dev src/fanal/main.py (8000, /docs)
pnpm api:lint && pnpm api:typecheck   # ruff check + ruff format --check ; mypy strict
pnpm api:test         # = cd apps/api && uv run pytest
pnpm api:types        # écrit apps/api/openapi.json puis régénère apps/web/src/api/schema.d.ts (commités)
pnpm api:types:check  # pnpm api:types, puis échoue si l'un des deux fichiers diffère de l'index git (avant push)
docker compose up -d db                # Postgres 16 sur 127.0.0.1:5432
docker build --tag fanal-api apps/api && infra/check-api-image.sh fanal-api   # image Cloud Run de l'API, vérifiée
GCP_PROJECT_ID=fanal-demo infra/deploy-api.sh --dry-run   # affiche le déploiement sans le lancer (idem setup-wif.sh, setup-scheduler.sh, setup-cloud-tasks.sh, map-api-domain.sh, deploy-pages.sh, neon-branch.sh) ; déploiement de main et prévisualisations par PR : docs/deployment.md
pnpm --filter @fanal/web build:mocks   # build du front qui répond avec les mocks, celui des prévisualisations de PR
cd apps/api && uv run alembic upgrade head   # migrations sur DATABASE_URL ; autres commandes dans docs/database.md
pnpm api:seed         # = cd apps/api && uv run fanal seed : remplace l'espace de démo Maison Lumen (--now 2026-12-03T08:00+01:00 : données des maquettes) ; chaque nuit, POST /internal/demo-reset (docs/demo.md)
cd apps/api && uv run fanal token-key  # nouvelle clé pour TOKEN_ENCRYPTION_KEY (jetons des réseaux chiffrés, docs/accounts.md)
cd apps/api && uv run fanal dispatch   # lance les tâches dues de la file (docs/queue.md) : publications par le Simulateur, e-mails par Resend avec RESEND_API_KEY, sinon écrits dans les logs ; ou POST /internal/dispatch avec INTERNAL_SECRET
cd apps/api && uv run fanal collect-stats   # chiffres de la veille des publications dans stats_daily (docs/stats.md), --day 2026-12-02 pour un autre jour ; ou POST /internal/collect-stats
cd apps/api && uv run fanal preview-emails  # les sept e-mails en HTML, texte brut et .eml dans apps/api/email-previews (ignoré), pour les relire (docs/emails.md)
```

- En développement, MSW répond aux appels de l'API (`apps/web/src/mocks/handlers.ts`) ; `VITE_API_MOCKS=off` dans `apps/web/.env.local` pour appeler la vraie API (son `CORS_ORIGINS` doit lister le front).
- Connexion avec les mocks : `camille@maisonlumen.fr` et `Lanterne2026` ; « Essayer la démo » ouvre Visiteur Démo, rédacteur de Maison Lumen. La session des mocks vit dans la page : un rechargement la perd (`docs/authentication.md`, « Web app »). Lien de mot de passe oublié des mocks : `/mot-de-passe-oublie?jeton=mock-reset-demo` ; lien d'invitation des mocks : `/invitation?jeton=mock-invitation-demo` (`lea@maisonlumen.fr`, sans compte, rédacteur avec validation requise, qui soumet ses publications) ; lien d'un lecteur, qui voit l'écran accès refusé sur `/publier` : `/invitation?jeton=mock-invitation-lecteur` (`ines@maisonlumen.fr`). Inscription avec Google des mocks : `/inscription/google` (Jade Morel, `jade.morel@gmail.com`, sans compte) ; une fois son compte créé, l'étape dit que l'inscription a expiré, jusqu'au rechargement.
- Sentry (front et API) ne démarre qu'avec un DSN (`VITE_SENTRY_DSN`, `SENTRY_DSN`) : jamais en local, en test ni en CI. Réglages de l'API dans `apps/api/src/fanal/settings.py`.
