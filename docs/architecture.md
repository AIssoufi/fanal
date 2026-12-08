# Fanal, architecture applicative

Version du 3 décembre 2026. Source : document d’architecture Fanal (Adam Issoufi).

## Objectifs et contraintes

Fanal tourne pour 0 € par mois : un front React sur Cloudflare Pages, une API Python (FastAPI) sur Cloud Run, une base Postgres chez Neon et des services annexes pris dans leurs offres gratuites. Seule la publication réelle sur X serait payante, et elle reste optionnelle.

L’application sert de démonstration technique. Elle doit montrer trois choses à un recruteur :

- un front React soigné, branché sur le design system Fanal, testé et accessible ;
- un back structuré : API typée, règles métier isolées, file de tâches fiable, tests ;
- une mise en production propre : déploiement automatique, prévisualisation par pull request, suivi des erreurs.

| Brique | Dans la démo | Pourquoi |
| --- | --- | --- |
| Comptes, connexion, rôles, équipe | Réel | Cœur de la démonstration back |
| Publications, brouillons, fil, validation | Réel | Données en base, règles métier testées |
| Médias | Réel | Stockés dans Cloudflare R2 |
| Programmation à l’heure prévue | Réel | File de tâches en base, répartiteur réveillé à l’heure de chaque tâche (ADR 0009) |
| Publication sur LinkedIn (profil personnel) | Réel, en option | Accès en libre service et gratuit |
| Publication sur X | Réel, en option payante | API facturée à l’usage, sans offre gratuite |
| Facebook, YouTube, TikTok | Simulé | Connecteur « Simulateur » qui imite une publication et ses statistiques |
| Statistiques | Simulées, réelles pour LinkedIn si possible | Le Simulateur génère des chiffres crédibles chaque jour |

Un compte de démonstration, remis à zéro chaque nuit, permet à un visiteur d’essayer l’app sans créer de compte.

## Vue d’ensemble

```mermaid
flowchart LR
  SPA["Application React<br/>Vite, TypeScript, TanStack<br/>Cloudflare Pages"] -- REST --> API["API FastAPI (Python)<br/>Docker sur Cloud Run"]
  API -- SQL --> DB[("Postgres (Neon)<br/>données + file de tâches")]
  SPA -- "envoi direct (URL signée)" --> R2["Cloudflare R2<br/>images et vidéos"]
  SCHED["Cloud Scheduler<br/>secours, stats, reset démo"] -- "POST /internal/dispatch" --> DISP["Répartiteur<br/>même image que l’API"]
  TASKS["Cloud Tasks<br/>à l’heure de chaque tâche"] -- "POST /internal/dispatch" --> DISP
  DISP -- "tâches dues (SKIP LOCKED)" --> DB
  DISP -- publie --> CONN["Connecteurs réseaux<br/>Simulateur, LinkedIn, X"]
  DISP -- e-mails --> MAIL["Resend"]
```

Le navigateur ne parle qu’à l’API, seule à toucher la base. Les médias partent directement dans R2 grâce à une URL signée par l’API. À l’heure de chaque tâche, Cloud Tasks réveille le répartiteur, qui publie les tâches dues et envoie les e-mails ; Cloud Scheduler le réveille aussi en secours (ADR 0009 : toutes les 15 minutes jusqu’au T05d, puis toutes les heures).

## Front-end

Application React en TypeScript, construite avec Vite, servie comme site statique par Cloudflare Pages (fanal.issoufi.fr).

| Besoin | Choix | Raison |
| --- | --- | --- |
| Routage | TanStack Router | Routes typées, paramètres de recherche validés |
| Données serveur | TanStack Query | Cache, rechargement, mises à jour optimistes |
| Formulaires | React Hook Form + Zod | Validation alignée sur celle de l’API |
| Client API | Types générés depuis l’OpenAPI de FastAPI (openapi-typescript) | Un changement d’API casse la compilation du front |
| Styles | vanilla-extract : contrat de thème généré depuis tokens.json, recipes pour les variantes | Jetons typés, aucun coût dans le navigateur, thème sombre vérifié par TypeScript |
| État local | useState, et un petit store Zustand pour le brouillon en cours | Le texte en cours survit à un changement d’écran |
| Maquettage des appels | MSW | Front développable et testable sans l’API |
| Tests | Vitest + Testing Library, Playwright pour les parcours | Unitaires rapides, parcours complets sur la prévisualisation |

Code rangé par fonctionnalité : auth, compose (création, fil, médias), calendar, drafts, review, accounts, team, stats, profile. Les composants génériques vivent dans `@fanal/ui`.

Les dates sont stockées en UTC côté API et affichées dans le fuseau de l’utilisateur (Europe/Paris par défaut).

### Design system et Storybook

- Les composants vivent dans le paquet `@fanal/ui`, importé par l’app comme une dépendance.
- Storybook est configuré dans ce paquet : stories par état (normal, survol, désactivé, erreur), contrôles, addon a11y. Son interface prend les couleurs de Fanal et sa navigation est en français, dans l’ordre de `docs/maquettes/storybook.md`.
- Ses pages de documentation (addon docs, `packages/ui/src/docs`) : un accueil, des pages de fondations générées depuis `tokens.json` et des guides tirés du README du design system, sans copie à maintenir.
- Publié sur Cloudflare Pages (storybook.fanal.issoufi.fr), avec prévisualisation par pull request.
- Les jetons sont générés depuis `docs/design-system/tokens.json` (paquet `@fanal/tokens` ou directement dans `@fanal/ui`).
- Aucun registre privé. `@fanal/ui` et `@fanal/tokens` publiés sur npm par release-please, sous licence PolyForm Noncommercial (ADR 0011).

## Back-end et API

Python, FastAPI, Pydantic v2, SQLAlchemy 2, migrations Alembic. Image Docker déployée sur Cloud Run.

Architecture en couches :

1. **domain** : entités et règles pures (limites de caractères par réseau, statuts et transitions, droits par rôle).
2. **application** : cas d’usage, un par action de l’interface. Ils dépendent d’interfaces, jamais d’une technologie.
3. **adapters** : dépôts SQLAlchemy, stockage R2, e-mails, connecteurs réseaux.
4. **api** : routeurs FastAPI, schémas, authentification.

| Ressource | Routes principales | Écrans |
| --- | --- | --- |
| auth | POST /auth/signup, /auth/login, /auth/refresh, /auth/logout, /auth/password-reset, /auth/password-reset/check, /auth/password-reset/confirm | Connexion, Créer un compte, Mot de passe oublié |
| posts | GET et POST /posts, PATCH et DELETE /posts/{id}, POST /posts/{id}/schedule, /publish-now, /submit, /approve, /request-changes, GET /posts/{id}/history | Nouvelle publication, Créer un fil, Brouillons, Relire |
| calendar | GET /calendar?from=&to=&networks= | Calendrier mois et semaine |
| media | POST /media/upload-url, GET /media, PATCH /media/{id} | Ajouter un média |
| accounts | GET /accounts, POST /accounts/connect/{network}, GET /accounts/callback/{network}, PATCH /accounts/{id}, POST /accounts/{id}/reconnect, DELETE /accounts/{id} | Comptes, Connecter, Reconnecter, Paramètres d’un compte |
| team | GET /members, PATCH /members/{id}, POST /invitations, GET /invitations/{token}, POST /invitations/{token}/accept, POST /access-requests | Comptes et équipe, Inviter un membre, Accès refusé |
| stats | GET /stats?period=7d, 30d ou 90d | Statistiques, Tableau de bord |
| me | GET et PATCH /me, POST /me/password | Mon profil |
| internal | POST /internal/dispatch, POST /internal/demo-reset | Appelés par Cloud Scheduler |

Erreurs au format JSON « problem details » (RFC 9457).

### Documentation de l’API

- `/docs` (Swagger UI, avec Authorize par JWT), `/redoc`, `/openapi.json`.
- Description, exemples et erreurs sur chaque route, regroupées par ressource.
- Routes `/internal` masquées (`include_in_schema=False`).
- Doc publique en production, sur `/docs` et `/redoc`. Pas de doc statique à part (décision d'Adam du 5 décembre 2026, T23e).

## Base de données

Postgres chez Neon (offre gratuite : 1 Go et 100 heures de calcul par mois par projet, 10 branches, veille après 5 minutes). Préféré à Supabase, dont l’offre gratuite met le projet en pause après une semaine d’inactivité.

| Table | Rôle | Champs clés |
| --- | --- | --- |
| workspaces | Espace de travail d’une marque | id, name |
| users | Personnes inscrites | id, email, password_hash, name, locale, timezone, password_changed_at |
| memberships | Lien personne ↔ espace | workspace_id, user_id, role (admin, editor, viewer), requires_review |
| invitations | Invitations en attente | email, role, token_hash, expires_at |
| refresh_tokens | Sessions ouvertes | user_id, token_hash, expires_at, revoked_at, replaced_at, persistent, session_id, session_started_at |
| password_resets | Liens de mot de passe oublié, valables une heure | user_id, token_hash, expires_at |
| auth_attempts | Tentatives de connexion et d’inscription, comptées contre les limites | kind, key_hash, attempted_at |
| social_accounts | Comptes réseaux connectés | workspace_id, network, display_name, handle, token_encrypted, expires_at, status, settings |
| account_connections | Connexions de comptes en cours, dix minutes (T17a) | workspace_id, user_id, network, account_id, state_hash, code_verifier_encrypted, redirect_uri, expires_at |
| posts | Une publication | workspace_id, author_id, title, body, status, scheduled_at, repeat_rule |
| thread_items | Messages suivants d’un fil | post_id, position, body |
| post_targets | Une publication sur un compte | post_id, social_account_id, status, external_id, published_at, last_error, attempts, first_attempt_at, last_attempt_at |
| media, post_media | Fichiers et leur ordre | name, r2_key, mime_type, size, alt_text, position |
| submissions | Soumissions d’une publication aux admins, pour son historique | post_id, submitter_id, created_at |
| reviews | Décisions de relecture | post_id, reviewer_id, decision, comment |
| jobs | File de tâches | kind, payload, run_at, status, attempts, locked_at, last_error |
| stats_daily | Chiffres par jour et par cible | post_target_id, day, impressions, interactions |

Statuts d’une publication : draft, pending_review, changes_requested, scheduled, published, failed. Transitions codées et testées dans domain.

Chaque table métier porte un workspace_id ; les dépôts filtrent toujours sur l’espace de l’utilisateur connecté. Index : jobs (status, run_at), posts (workspace_id, scheduled_at).

## Programmation et connecteurs

File de tâches dans Postgres, vidée par le répartiteur à l’heure de chaque tâche, plus un passage de secours de Cloud Scheduler (ADR 0009).

1. « Programmer » : transaction qui passe la publication en scheduled, crée un post_target par compte et une tâche publish_target par cible (run_at = heure prévue).
2. Cloud Scheduler appelle POST /internal/dispatch (jeton OIDC Google vérifié).
3. Le répartiteur prend au plus 20 tâches dues avec `SELECT … FOR UPDATE SKIP LOCKED`.
4. Il appelle le connecteur du réseau et enregistre le résultat sur la cible.
5. Échec : nouvelle tentative à 1, 5 puis 15 minutes ; après 5 essais, la cible passe en failed et un e-mail part.
6. « Répéter chaque jour » : la réussite crée la tâche du lendemain.

Livraison au moins une fois : chaque cible porte une clé d’idempotence, une cible publiée n’est jamais renvoyée. Les e-mails passent par la même file (tâches send_email).

Interface commune `Publisher` : `publish()`, `refresh_token()`, `fetch_stats()`.

| Connecteur | Statut | Coût |
| --- | --- | --- |
| Simulateur | Par défaut pour tous les réseaux | Gratuit |
| LinkedIn (profil personnel) | Réel, optionnel (produit « Share on LinkedIn », permission w_member_social) | Gratuit |
| X | Réel, optionnel | 0,015 $ par post, 0,20 $ avec lien |
| Facebook, YouTube, TikTok | Simulés | Gratuit |

OAuth 2.0 avec PKCE et state ; jetons chiffrés en base avec une clé hors base.

## Authentification, rôles et sécurité

- Argon2id ; règles : 8 caractères minimum, un chiffre, une majuscule.
- JWT d’accès 15 minutes en mémoire côté front ; jeton de renouvellement en cookie httpOnly, Secure, SameSite=Lax, tournant, stocké haché.
- Google (OpenID Connect, sans Authlib : ADR 0010) en option, pour un compte existant à la même adresse vérifiée.
- Mot de passe oublié : lien à usage unique valable une heure ; changement de mot de passe = fermeture des autres sessions.
- Rôles admin, editor, viewer + « validation requise » ; vérifiés dans les cas d’usage.
- CORS limité au front, limite de tentatives sur /auth, CSP via Cloudflare Pages.
- Secrets via Google Secret Manager ; jamais dans le dépôt.
- Compte de démo « Maison Lumen », remis à zéro chaque nuit par /internal/demo-reset ; aucun compte réel branché.

## Hébergement et coûts

| Brique | Service | Offre gratuite |
| --- | --- | --- |
| Front, Storybook, doc API | Cloudflare Pages | Site statique gratuit |
| API et répartiteur | Google Cloud Run | 2 millions de requêtes, 180 000 vCPU-s, 360 000 Gio-s par mois |
| Appels planifiés | Google Cloud Scheduler | 3 tâches par compte de facturation (2 utilisées) |
| Base | Neon | 1 Go, 100 h de calcul par mois, 10 branches |
| Médias | Cloudflare R2 | 10 Go, sortie gratuite |
| E-mails | Resend | 3 000 par mois, 100 par jour |
| Erreurs | Sentry Developer | 5 000 erreurs par mois |

Compte de facturation Google obligatoire (alerte de budget à 1 €). Démarrage plus lent après une période sans trafic. Régions : europe-west1 (Cloud Run), Francfort (Neon).

## Organisation du code, tests et CI

```
fanal/
  apps/web/              application React (package.json, private)
  apps/api/              API FastAPI (pyproject.toml géré par uv)
  packages/ui/           @fanal/ui : composants + Storybook
  packages/tokens/       @fanal/tokens : jetons du design system
  infra/                 scripts de déploiement Cloud Run et Cloud Scheduler
  docs/                  maquettes, design system, architecture, ADR
  .github/workflows/     CI et déploiement
```

Chaque ensemble a son dossier, ses dépendances et sa version : il peut sortir du dépôt sans réécriture. Workspaces pnpm : l’application web est marquée private, `@fanal/ui` et `@fanal/tokens` sont publiables sur npm (ADR 0011). release-please gère les versions Node et Python.

| Niveau | Outils |
| --- | --- |
| Qualité | Ruff, mypy, ESLint, tsc |
| Domaine | pytest |
| Intégration | pytest + Postgres en conteneur |
| Front | Vitest + Testing Library + MSW |
| Parcours | Playwright |
| Accessibilité | axe dans Playwright, addon a11y de Storybook |

CI : sur chaque PR, qualité + tests + image Docker + branche Neon + prévisualisations (Pages pour le front et Storybook, révision Cloud Run sans trafic) + Playwright. Sur main : migrations Alembic puis déploiement. Authentification GitHub → Google Cloud par Workload Identity Federation (aucune clé stockée).

## Décisions par défaut (modifiables)

- API en Python (FastAPI).
- X : connecteur simulé par défaut, connecteur réel en ticket optionnel.
- Sous-domaines : fanal.issoufi.fr, storybook.fanal.issoufi.fr, api.fanal.issoufi.fr.
- Connexion Google : faite (T25) ; l’inscription avec Google attend l’issue #135.
