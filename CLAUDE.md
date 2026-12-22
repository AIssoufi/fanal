# Fanal, consignes pour l'agent

Fanal est une application de programmation de publications sur les réseaux sociaux, construite comme projet de démonstration technique par Adam Issoufi. La marque fictive utilisée dans les données de démo est **Maison Lumen**.

Ce fichier est relu à chaque session. Il prime sur tes habitudes par défaut.

## Sources de vérité

| Sujet | Fichier | Règle |
| --- | --- | --- |
| Écrans, textes, états | `docs/maquettes/*.dc.html` | Reproduire fidèlement. Ne les modifier que pour appliquer une décision du designer (voir « Interdits »). |
| Règles de conception | fin de `docs/design-system/README.md` | Valent pour les maquettes et le code ; elles priment sur une maquette plus ancienne. |
| Couleurs, typo, espacements | `docs/design-system/tokens.json` | Aucune valeur en dur dans le code : tout passe par les jetons. |
| Écarts au design | issues GitHub labellisées `deviation` | Tout choix de design fait en codant, absent des maquettes ou contraire à elles, devient au moment où il est fait une issue `deviation` et `needs-designer`, sous-issue du ticket, que le designer tranche par un commentaire « Décision : » (skill `ticket-deviations`, guide du designer dans `docs/deviations/README.md`). Une décision qui change une maquette, les jetons ou un document de design est reportée dans cette source par la session qui applique l'écart, dans sa pull request. La skill `design-deviations` dit ce qui compte comme écart de design. `docs/maquettes/ecarts.md` et `decisions-6-decembre.md` sont une archive. |
| Paquets de design | issues GitHub labellisées `design-package` | Le paquet est copié sans changement dans les dossiers de design de Fanal, `docs/maquettes/` (écrans, captures, brief, `TICKETS.md`) et `docs/design-system/` (jetons, règles, composants), jamais dans `docs/design/`, par une pull request qui ferme l'issue. |
| Composants de base | `docs/design-system/components/*/README.md` | API et variantes à respecter dans `@fanal/ui`. |
| Architecture, données, API | `docs/architecture.md` | En cas de doute, ce document tranche. Une décision contraire passe par un ADR. |
| Travail à faire | issues GitHub de `AIssoufi/fanal` | Un ticket par issue, écrit en français ; plusieurs tickets avancent en même temps, chacun dans son worktree. Plus de backlog local : l'ancien `docs/backlog.md` (T01 à T30) reste lisible par `git show 0f98e40:docs/backlog.md`. |
| Décisions passées | `docs/adr/` | Lire avant de remettre un choix en question. |

Lecture des maquettes : voir `docs/maquettes/README.md`.

## Pile technique

- Node LTS (26), pnpm 9 (workspaces), TypeScript strict.
- Front : React 19, Vite, TanStack Router, TanStack Query, React Hook Form + Zod, vanilla-extract, Zustand, MSW, Vitest, Testing Library, Playwright, axe.
- Storybook 11 dans `packages/ui` (ADR 0007 : Storybook 8 n'accepte pas Vite 8).
- API : Python 3.13, uv, FastAPI, Pydantic v2, SQLAlchemy 2 (async, psycopg 3), Alembic, pytest, Ruff, mypy.
- Base : Postgres 16 (Neon en ligne, conteneur Docker en local et en CI).

Avant d'ajouter une dépendance absente de cette liste, explique pourquoi dans le plan du ticket.

## Organisation du dépôt

```
apps/web/            application React (@fanal/web, private)
apps/api/            API FastAPI (pyproject.toml, uv)
  src/fanal/domain/        entités et règles pures, aucun import d'infrastructure
  src/fanal/application/   cas d'usage, un fichier par action
  src/fanal/adapters/      SQLAlchemy, R2, Resend, connecteurs réseaux
  src/fanal/api/           routeurs, schémas, dépendances, auth
packages/ui/         @fanal/ui : composants, recipes, Storybook ; publié sur npm à chaque release (ADR 0011)
packages/tokens/     @fanal/tokens : thème vanilla-extract généré depuis tokens.json ; publié sur npm à chaque release
infra/               scripts gcloud (Cloud Run, Scheduler, Secret Manager)
scripts/             contrôle et publication des paquets npm (npm-packages)
docs/                maquettes, design system, architecture, ADR
```

## Commandes (à tenir à jour ici ; détail dans `docs/commands.md`)

```
nvm install && nvm use   # Node 26
npm install --global "$(node -p 'require("./package.json").packageManager')"   # pnpm 9.15
pnpm install
pnpm dev              # scripts dev de tous les paquets en parallèle : web (5173), storybook (6006)
pnpm test             # vitest sur tous les paquets (vitest.config.ts racine, projets)
pnpm e2e              # vide la base fanal_e2e, y écrit la démo, API (8010), build web, vite preview (4180), parcours Playwright de apps/web/e2e ; Chromium : pnpm e2e:install ; base : docker compose up -d db ; en local, une spec seule : pnpm e2e e2e/<spec>.spec.ts (étape 4)
pnpm lint && pnpm typecheck   # eslint + prettier --check ; tsc strict racine et paquets
pnpm format           # prettier --write
pnpm --filter @fanal/tokens generate   # régénère packages/tokens/src/generated/tokens.ts (commité) depuis tokens.json
pnpm packages:check   # emballe @fanal/tokens et @fanal/ui comme npm les recevrait, puis les installe dans une appli hors du monorepo qui vérifie ses types et se construit (registre npm requis, job Packages de la CI) ; --registry : vérifie les versions publiées depuis npm (signatures, provenance) ; build publié d'un paquet : pnpm --filter <paquet> build:package ; publication par le workflow Release Please (pnpm packages:publish, docs/ci.md « npm packages »)
python3 docs/maquettes/check_tokens.py   # les maquettes n'emploient que les valeurs de tokens.json ; lancé par la CI (job Web) à chaque PR, un échec la bloque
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

- Tests de la base (marqueur `database`) : `docker compose up -d db` et `DATABASE_URL` dans `apps/api/.env`, sinon sautés en local ; obligatoires en CI.
- Après tout changement de route ou de schéma de l'API, lancer `pnpm api:types` et commiter les deux fichiers : `pnpm api:types:check` avant le push, pytest et la CI échouent sinon.
- En développement, MSW répond aux appels de l'API (`apps/web/src/mocks/handlers.ts`) ; `VITE_API_MOCKS=off` dans `apps/web/.env.local` pour appeler la vraie API (son `CORS_ORIGINS` doit lister le front).
- Connexion avec les mocks : `camille@maisonlumen.fr` et `Lanterne2026` ; « Essayer la démo » ouvre Visiteur Démo, rédacteur de Maison Lumen. La session des mocks vit dans la page : un rechargement la perd (`docs/authentication.md`, « Web app »). Lien de mot de passe oublié des mocks : `/mot-de-passe-oublie?jeton=mock-reset-demo` ; lien d'invitation des mocks : `/invitation?jeton=mock-invitation-demo` (`lea@maisonlumen.fr`, sans compte, rédacteur avec validation requise, qui soumet ses publications) ; lien d'un lecteur, qui voit l'écran accès refusé sur `/publier` : `/invitation?jeton=mock-invitation-lecteur` (`ines@maisonlumen.fr`). Inscription avec Google des mocks : `/inscription/google` (Jade Morel, `jade.morel@gmail.com`, sans compte) ; une fois son compte créé, l'étape dit que l'inscription a expiré, jusqu'au rechargement.
- Sentry (front et API) ne démarre qu'avec un DSN (`VITE_SENTRY_DSN`, `SENTRY_DSN`) : jamais en local, en test ni en CI. Réglages de l'API dans `apps/api/src/fanal/settings.py`.

- TypeScript reste en 6.0 : typescript-eslint 8 n'accepte pas encore TypeScript 7.
- Tests web : pas de globals Vitest, importer `describe`, `it`, `expect` ; fichiers `*.test.tsx` à côté du composant.

## Conventions front

- Code rangé par fonctionnalité dans `apps/web/src/features/<nom>/` (auth, compose, calendar, drafts, review, accounts, team, stats, profile, dashboard).
- Styles en `.css.ts` (vanilla-extract) avec `vars` du contrat de thème. Variantes avec `recipe`. Pas de CSS global hors reset et polices.
- Valeur de `reference-classes.css` sans jeton : prendre le jeton le plus proche (6 px → `space[2]`, 10 → `space[3]`, 18 → `space[4]`, 22 → `space[6]`, rayons 7 et 9 → `radius.sm`). Seules les épaisseurs de bordure et l'anneau de focus sont des constantes nommées (`packages/ui/src/styles/constants.ts`). Décision d'Adam du 3 décembre 2026. Une valeur sans aucune catégorie de jeton (largeur de dialogue, opacité du voile) devient une constante nommée dans le dossier de son composant.
- Thème clair par défaut, thème sombre prévu par le contrat dès le départ.
- Appels API uniquement via le client typé généré. Jamais de `fetch` dispersé dans les composants.
- Textes d'interface en français, repris mot pour mot des maquettes. Pas d'emoji.
- Accessibilité : cibles tactiles de 44 px minimum, contraste 4,5:1, focus visible, libellés sur tous les champs et boutons icône, navigation clavier complète des modales.
- Dates en UTC côté API, affichées dans le fuseau de l'utilisateur (Europe/Paris par défaut), format français.

## Conventions back

- Le domaine ne connaît ni FastAPI ni SQLAlchemy. Les cas d'usage reçoivent leurs dépendances (dépôts, horloge, publisher) par interface.
- Erreurs au format problem details (RFC 9457), `application/problem+json`.
- Clés primaires UUID, dates en `timestamptz` stockées en UTC.
- Toute table métier porte `workspace_id` ; tout dépôt filtre sur l'espace de l'utilisateur connecté. Un test d'isolation par ressource.
- Chaque route a un `summary`, une description, des exemples et ses réponses d'erreur documentées (Swagger sur `/docs`). Routes `/internal` masquées.
- Une migration Alembic par changement de schéma, jamais de modification d'une migration déjà fusionnée.

## Git

- Un worktree Worktrunk par ticket, sur une branche nommée d'après sa clé, `issue-<numéro>` (`issue-135`), jamais dans la copie principale du dépôt (skill `ticket-worktree`). Les anciennes branches `t07-connexion` datent du backlog local.
- Commits au format Conventional Commits, en anglais court : `feat(web): add login screen`.
- Une pull request par ticket ; sa description commence par `Closes #<numéro>`, puis donne la liste des critères cochés et les écarts du ticket (`deviations.pl list issue-<numéro>`, skill `ticket-deviations`) ; elle ferme ceux qu'elle applique (`Closes #<écart>`).
- Titre de PR au nom du ticket, jamais au format Conventional Commits (`#135 Sign-up with Google`) : il finit dans le corps du commit de fusion, et release-please compterait le changement deux fois. Fusion par commit de fusion (`gh pr merge <n> --merge --body "Closes #<numéro>"`), CI verte obligatoire (`docs/ci.md`).

## Façon de travailler

1. Lire le ticket (`gh issue view <numéro> --comments`), puis les maquettes et sections d'architecture qu'il cite.
2. Écrire un plan court (fichiers touchés, tests prévus, écarts au design attendus, dépendance nouvelle et sa raison) et le faire valider avant de coder :
   - session lancée par la session maître (`$TICKET_MASTER` défini) : poster le plan en commentaire de l'issue (`gh issue comment <numéro> --body-file <plan>`), l'annoncer au maître avec `~/.claude/skills/ticket-worker/scripts/report.sh "PLAN: issue-135 <lien du commentaire>"`, qui imprime `SEND <maître> <ligne>` : envoyer cette ligne au maître avec l'outil SendMessage, puis finir le tour : la réponse du maître réveille la session. `PLAN OK` : coder. `PLAN À REVOIR` et ses points : corriger le plan, le poster et l'annoncer de la même façon ;
   - session ouverte par Adam, sans maître : attendre sa validation, sauf s'il a demandé d'enchaîner.
3. Coder par petites étapes, tests compris. Chaque choix de design absent des maquettes ou contraire à elles devient un écart au moment où il est fait, et non une mention « à valider par Adam » dans le ticket ni une ligne d'un fichier : une issue `deviation`, sous-issue du ticket, ouverte par `~/.claude/skills/ticket-deviations/scripts/deviations.pl add issue-<numéro>` (skill `ticket-deviations`), puis le ticket continue. La skill `design-deviations` (`.claude/skills/design-deviations/SKILL.md`) dit ce qui compte comme écart de design dans Fanal.
4. Vérifier : en local, des vérifications ciblées (lint et format des fichiers changés, typecheck du paquet, `vitest related --run`, spec touchée sur Chromium avec un seul worker via `heavy.sh`, build seulement si le changement peut le casser) ; la suite complète tourne en CI. Le serveur de la flotte (4 threads) fait tourner une douzaine de sessions, et la CI relance tout à chaque push ; `heavy.sh` est `~/.claude/skills/verify-and-merge/scripts/heavy.sh`, qui ne laisse tourner que deux commandes lourdes à la fois sur tout le serveur (skill `verify-and-merge`, section 3). Hors CI, Vitest prend au plus 2 workers et Playwright 1 (`vitest.config.ts`, `apps/web/playwright.config.ts`).
   - **Avant push**, ce que le changement touche : `pnpm api:lint` et `pnpm api:typecheck` (ruff, mypy) ; les fichiers pytest touchés (`pnpm api:test tests/<fichier>.py`) ; ESLint et Prettier des fichiers changés (`pnpm exec eslint <fichiers>`, `pnpm exec prettier --check <fichiers>`) ; le typecheck du paquet changé (`pnpm --filter <paquet> typecheck`) ; `pnpm vitest related --run <fichiers changés>` ; `pnpm api:types:check` ; la spec Playwright que le changement ajoute ou modifie, seule : `heavy.sh pnpm e2e e2e/<spec>.spec.ts` (Postgres : `docker compose up -d db`) ; le build (`heavy.sh pnpm build`) seulement si le changement peut le casser (configuration du build, dépendance, import ou fichier que seul le build résout). Pour un écran, comparer avec la maquette dans un navigateur sans écran, avec `playwright-cli` (skill `verify-and-merge`).
   - **CI** : tests unitaires complets, tests d'intégration sur Postgres, parcours e2e Playwright, build, paquets npm (`docs/ci.md`). Plus de Postgres Docker ni de `pnpm e2e` complet en local avant chaque push : seulement pour lancer seule une spec touchée ou pour reproduire un échec de la CI. Attendre la CI en tâche de fond (`gh pr checks <pr> --watch` lancé en arrière-plan), jamais dans une boucle au premier plan.
5. Cocher les critères dans la description de l'issue, commiter ; la pull request ferme l'issue à la fusion.
6. Résumer en quelques lignes : ce qui est fait, ce qui reste, les écarts ouverts avec leurs liens. Lancée par le maître, la session lui envoie la ligne `DONE:` ou `WAITING:` de la skill `ticket-worker`.

Une session ne traite qu'un ticket : le suivant part dans une autre session.

Si un ticket est trop gros pour une session, découpe-le en sous-issues de son issue, une par sous-étape, et termine proprement la première ; l'issue parente reste ouverte jusqu'à la dernière.

### Validation des plans par la session maître

La session maître (skill `repo-master`) valide le plan de chaque session de ticket qu'elle a lancée. Elle lit le commentaire du plan et l'issue, jamais le code, et vérifie :

- que chaque critère du ticket est couvert et a ses tests ;
- que les écarts au design attendus sont annoncés ;
- qu'une dépendance absente de la pile technique a sa raison ;
- que le plan suit `docs/architecture.md` et les ADR, ou prévoit l'ADR qui en change ;
- qu'il ne touche pas les mêmes fichiers qu'un autre ticket en cours, sinon elle le dit dans sa réponse.

Elle répond à la session du ticket, qui tourne dans la fenêtre de la session tmux `fleet` nommée d'après sa clé (`issue-135`), par un message de l'outil SendMessage adressé à ce nom : `PLAN OK: issue-135`, ou `PLAN À REVOIR: issue-135` suivi des points. Un plan qui demande une action sur un compte en ligne, un service payant, un secret ou une décision qui revient à Adam n'est pas validé par le maître : il le transmet à Adam et attend sa réponse.

## Interdits

- Écrire un secret, un mot de passe ou une clé dans le dépôt. Utiliser `.env` (ignoré) et `.env.example` (valeurs factices).
- Activer un service payant, ou une option payante d'un service gratuit, sans accord explicite.
- Lancer `gcloud`, `wrangler` ou toute action sur un compte en ligne sans accord explicite d'Adam dans la session. Seule exception, décidée par Adam le 8 décembre 2026 et élargie aux écarts le 9 décembre (#156) : une session de ticket pousse la branche de son ticket, ouvre sa pull request et la fusionne quand la CI est verte, sans demander ; les issues de ses sous-étapes aussi, et les issues de ses écarts (`deviations.pl add`, labels compris).
- Modifier les fichiers `.dc.html`, `canvas.json`, le contenu de `docs/design-system/` ou la table des routes de `docs/maquettes/README.md`, sauf pour appliquer une décision du designer ou copier un paquet de design, en citant son issue dans le commit et la pull request.
- Désactiver un test, un contrôle de lint ou de type pour faire passer la CI.
- Inventer des textes d'interface absents des maquettes sans ouvrir leur écart (skill `ticket-deviations`).
