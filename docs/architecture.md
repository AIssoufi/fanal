# Fanal, application architecture

Version of 3 December 2026. Source: the architecture document of Fanal (Adam Issoufi).

## Goals and constraints

Fanal runs for €0 a month: a React front end on Cloudflare Pages, a Python API (FastAPI) on Cloud Run, a Postgres database on Neon and side services taken in their free tiers. Only real publishing on X would cost money, and it stays optional.

The app is a technical demo. It must show three things to a recruiter:

- a polished React front end, plugged into the Fanal design system, tested and accessible;
- a structured back end: a typed API, isolated business rules, a reliable queue of jobs, tests;
- a clean release to production: automatic deployment, a preview per pull request, error tracking.

| Part                                      | In the demo                              | Why                                                                                |
| ----------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------- |
| Accounts, sign-in, roles, team            | Real                                     | Core of the back-end demo                                                          |
| Posts, drafts, threads, review            | Real                                     | Data in the database, tested business rules                                        |
| Media                                     | Real                                     | Stored in Cloudflare R2                                                            |
| Scheduling at the planned time            | Real                                     | Queue of jobs in the database, dispatcher woken at the time of each job (ADR 0009) |
| Publishing on LinkedIn (personal profile) | Real, optional                           | Self-service and free access                                                       |
| Publishing on X                           | Real, a paid option                      | Pay-per-use API, without a free tier                                               |
| Facebook, YouTube, TikTok                 | Simulated                                | The Simulator connector, which mimics a post and its statistics                    |
| Statistics                                | Simulated, real for LinkedIn if possible | The Simulator makes believable figures each day                                    |

A demo account, reset every night, lets a visitor try the app without creating an account.

## Overview

```mermaid
flowchart LR
  SPA["React app<br/>Vite, TypeScript, TanStack<br/>Cloudflare Pages"] -- REST --> API["FastAPI API (Python)<br/>Docker on Cloud Run"]
  API -- SQL --> DB[("Postgres (Neon)<br/>data + queue of jobs")]
  SPA -- "direct upload (signed URL)" --> R2["Cloudflare R2<br/>images and videos"]
  SCHED["Cloud Scheduler<br/>safety run, stats, demo reset"] -- "POST /internal/dispatch" --> DISP["Dispatcher<br/>same image as the API"]
  TASKS["Cloud Tasks<br/>at the time of each job"] -- "POST /internal/dispatch" --> DISP
  DISP -- "due jobs (SKIP LOCKED)" --> DB
  DISP -- publishes --> CONN["Network connectors<br/>Simulator, LinkedIn, X"]
  DISP -- e-mails --> MAIL["Resend"]
```

The browser talks to the API only, the one part that reaches the database. Media go straight to R2 through a URL that the API signs. At the time of each job, Cloud Tasks wakes the dispatcher, which publishes the due jobs and sends the e-mails; Cloud Scheduler also wakes it as a safety net (ADR 0009: every 15 minutes until T05d, then every hour).

## Front end

A React app in TypeScript, built with Vite, served as a static site by Cloudflare Pages (fanal.issoufi.fr).

| Need         | Choice                                                                               | Reason                                                                 |
| ------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Routing      | TanStack Router                                                                      | Typed routes, validated search parameters                              |
| Server data  | TanStack Query                                                                       | Cache, refetching, optimistic updates                                  |
| Forms        | React Hook Form + Zod                                                                | Validation in line with that of the API                                |
| API client   | Types generated from the OpenAPI schema of FastAPI (openapi-typescript)              | A change of the API breaks the build of the front end                  |
| Styles       | vanilla-extract: theme contract generated from tokens.json, recipes for the variants | Typed tokens, no cost in the browser, dark theme checked by TypeScript |
| Local state  | useState, and a small Zustand store for the draft being written                      | The text being written survives a change of screen                     |
| Mocked calls | MSW                                                                                  | A front end that can be developed and tested without the API           |
| Tests        | Vitest + Testing Library, Playwright for the journeys                                | Fast unit tests, full journeys on the preview                          |

Code grouped by feature: auth, compose (creation, threads, media), calendar, drafts, review, accounts, team, stats, profile. The generic components live in `@fanal/ui`.

Dates are stored in UTC by the API and shown in the time zone of the user (Europe/Paris by default).

### Design system and Storybook

- The components live in the `@fanal/ui` package, which the app imports as a dependency.
- Storybook is set up in this package: stories per state (normal, hover, disabled, error), controls, the a11y addon. Its interface takes the colors of Fanal and its navigation is in French, in the order of `docs/maquettes/storybook.md`.
- Its documentation pages (docs addon, `packages/ui/src/docs`): a home page, foundation pages generated from `tokens.json` and guides drawn from the README of the design system, without a copy to maintain.
- Published on Cloudflare Pages (storybook.issoufi.fr), with a preview per pull request.
- The tokens are generated from `docs/design-system/tokens.json` (the `@fanal/tokens` package, or straight in `@fanal/ui`).
- No private registry. `@fanal/ui` and `@fanal/tokens` published on npm by release-please, under the PolyForm Noncommercial license (ADR 0011).

## Back end and API

Python, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic migrations. A Docker image deployed on Cloud Run.

Layered architecture:

1. **domain**: entities and pure rules (character limits per network, statuses and transitions, rights per role).
2. **application**: use cases, one per action of the interface. They depend on interfaces, never on a technology.
3. **adapters**: SQLAlchemy repositories, R2 storage, e-mails, network connectors.
4. **api**: FastAPI routers, schemas, authentication.

| Resource | Main routes                                                                                                                                                     | Screens                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| auth     | POST /auth/signup, /auth/login, /auth/refresh, /auth/logout, /auth/password-reset, /auth/password-reset/check, /auth/password-reset/confirm                     | Connexion, Créer un compte, Mot de passe oublié         |
| posts    | GET and POST /posts, PATCH and DELETE /posts/{id}, POST /posts/{id}/move, /schedule, /publish-now, /submit, /approve, /request-changes, GET /posts/{id}/history | Nouvelle publication, Créer un fil, Brouillons, Relire  |
| calendar | GET /calendar?from=&to=&networks=                                                                                                                               | Calendrier, month and week                              |
| media    | POST /media/upload-url, GET /media, PATCH /media/{id}                                                                                                           | Ajouter un média                                        |
| accounts | GET /accounts, POST /accounts/connect/{network}, GET /accounts/callback/{network}, PATCH /accounts/{id}, POST /accounts/{id}/reconnect, DELETE /accounts/{id}   | Comptes, Connecter, Reconnecter, Paramètres d’un compte |
| team     | GET /members, PATCH /members/{id}, POST /invitations, GET /invitations/{token}, POST /invitations/{token}/accept, POST /access-requests                         | Comptes et équipe, Inviter un membre, Accès refusé      |
| stats    | GET /stats?period=7d, 30d or 90d                                                                                                                                | Statistiques, Tableau de bord                           |
| me       | GET and PATCH /me, POST /me/password                                                                                                                            | Mon profil                                              |
| internal | POST /internal/dispatch, POST /internal/demo-reset                                                                                                              | Called by Cloud Scheduler                               |

Errors in the JSON "problem details" format (RFC 9457).

### API documentation

- `/docs` (Swagger UI, with Authorize by JWT), `/redoc`, `/openapi.json`.
- A description, examples and errors on each route, grouped by resource.
- `/internal` routes hidden (`include_in_schema=False`).
- Public documentation in production, on `/docs` and `/redoc`. No separate static documentation (decision of Adam of 5 December 2026, T23e).

## Database

Postgres on Neon (free plan: 1 GB and 100 hours of compute per month per project, 10 branches, sleep after 5 minutes). Preferred to Supabase, whose free plan pauses the project after a week without activity.

| Table               | Role                                                     | Key fields                                                                                                             |
| ------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| workspaces          | Workspace of a brand                                     | id, name                                                                                                               |
| users               | People who signed up                                     | id, email, password_hash, name, locale, timezone, password_changed_at                                                  |
| memberships         | Link between a person and a workspace                    | workspace_id, user_id, role (admin, editor, viewer), requires_review                                                   |
| invitations         | Pending invitations                                      | email, role, token_hash, expires_at                                                                                    |
| refresh_tokens      | Open sessions                                            | user_id, token_hash, expires_at, revoked_at, replaced_at, persistent, session_id, session_started_at                   |
| password_resets     | Forgotten-password links, valid for an hour              | user_id, token_hash, expires_at                                                                                        |
| auth_attempts       | Sign-in and sign-up attempts, counted against the limits | kind, key_hash, attempted_at                                                                                           |
| social_accounts     | Connected social accounts                                | workspace_id, network, display_name, handle, token_encrypted, expires_at, status, settings                             |
| account_connections | Connections of accounts under way, ten minutes (T17a)    | workspace_id, user_id, network, account_id, state_hash, code_verifier_encrypted, redirect_uri, expires_at              |
| posts               | A post                                                   | workspace_id, author_id, title, body, status, scheduled_at, repeat_rule                                                |
| thread_items        | Following messages of a thread                           | post_id, position, body                                                                                                |
| post_targets        | A post on one account                                    | post_id, social_account_id, status, external_id, published_at, last_error, attempts, first_attempt_at, last_attempt_at |
| media, post_media   | Files and their order                                    | name, r2_key, mime_type, size, alt_text, position                                                                      |
| submissions         | Submissions of a post to the admins, for its history     | post_id, submitter_id, created_at                                                                                      |
| reviews             | Review decisions                                         | post_id, reviewer_id, decision, comment                                                                                |
| jobs                | Queue of jobs                                            | kind, payload, run_at, status, attempts, locked_at, last_error                                                         |
| stats_daily         | Figures per day and per target                           | post_target_id, day, impressions, interactions                                                                         |

Statuses of a post: draft, pending_review, changes_requested, scheduled, published, failed. Transitions coded and tested in domain.

Every business table has a workspace_id; repositories always filter on the workspace of the signed-in user. Indexes: jobs (status, run_at), posts (workspace_id, scheduled_at).

## Scheduling and connectors

A queue of jobs in Postgres, emptied by the dispatcher at the time of each job, plus a safety run of Cloud Scheduler (ADR 0009).

1. "Programmer": a transaction that moves the post to scheduled, creates a post_target per account and a publish_target job per target (run_at = scheduled time).
2. Cloud Scheduler calls POST /internal/dispatch (a Google OIDC token, checked).
3. The dispatcher takes at most 20 due jobs with `SELECT … FOR UPDATE SKIP LOCKED`.
4. It calls the connector of the network and records the result on the target.
5. Failure: a retry after 1, 5 then 15 minutes; after 5 attempts, the target moves to failed and an e-mail goes out.
6. "Répéter chaque jour": a success creates the job of the next day.

Delivery at least once: each target carries an idempotency key, and a published target is never sent again. E-mails go through the same queue (send_email jobs).

A common `Publisher` interface: `publish()`, `refresh_token()`, `fetch_stats()`.

| Connector                   | Status                                                                   | Cost                               |
| --------------------------- | ------------------------------------------------------------------------ | ---------------------------------- |
| Simulator                   | Default for every network                                                | Free                               |
| LinkedIn (personal profile) | Real, optional ("Share on LinkedIn" product, w_member_social permission) | Free                               |
| X                           | Real, optional                                                           | $0.015 per post, $0.20 with a link |
| Facebook, YouTube, TikTok   | Simulated                                                                | Free                               |

OAuth 2.0 with PKCE and state; tokens encrypted in the database with a key kept outside the database.

## Authentication, roles and security

- Argon2id; rules: 8 characters at least, a digit, an uppercase letter.
- An access JWT of 15 minutes in memory in the front end; a refresh token in an httpOnly, Secure, SameSite=Lax cookie, rotating, stored hashed.
- Google (OpenID Connect, without Authlib: ADR 0010) as an option, for an account that exists at the same verified address.
- Forgotten password: a single-use link valid for an hour; a change of password closes the other sessions.
- Roles admin, editor, viewer + "review required"; checked in the use cases.
- CORS limited to the front end, a limit on attempts on /auth, CSP through Cloudflare Pages.
- Secrets in Google Secret Manager; never in the repository.
- The "Maison Lumen" demo account, reset every night by /internal/demo-reset; no real account plugged in.

## Hosting and costs

| Part                           | Service                | Free tier                                                   |
| ------------------------------ | ---------------------- | ----------------------------------------------------------- |
| Front end, Storybook, API docs | Cloudflare Pages       | Free static site                                            |
| API and dispatcher             | Google Cloud Run       | 2 million requests, 180,000 vCPU-s, 360,000 GiB-s per month |
| Scheduled calls                | Google Cloud Scheduler | 3 jobs per billing account (2 used)                         |
| Database                       | Neon                   | 1 GB, 100 h of compute per month, 10 branches               |
| Media                          | Cloudflare R2          | 10 GB, free egress                                          |
| E-mails                        | Resend                 | 3,000 per month, 100 per day                                |
| Errors                         | Sentry Developer       | 5,000 errors per month                                      |

A Google billing account is required (budget alert at €1). A slower start after a while without traffic. Regions: europe-west1 (Cloud Run), Frankfurt (Neon).

## Organization of the code, tests and CI

```
fanal/
  apps/web/              React app (package.json, private)
  apps/api/              FastAPI API (pyproject.toml managed by uv)
  packages/ui/           @fanal/ui: components + Storybook
  packages/tokens/       @fanal/tokens: tokens of the design system
  infra/                 deployment scripts for Cloud Run and Cloud Scheduler
  docs/                  mockups, design system, architecture, ADRs
  .github/workflows/     CI and deployment
```

Each part has its own folder, dependencies and version: it can leave the repository without a rewrite. pnpm workspaces: the web app is marked private, `@fanal/ui` and `@fanal/tokens` can be published on npm (ADR 0011). release-please handles the Node and Python versions.

| Level         | Tools                                      |
| ------------- | ------------------------------------------ |
| Quality       | Ruff, mypy, ESLint, tsc                    |
| Domain        | pytest                                     |
| Integration   | pytest + Postgres in a container           |
| Front end     | Vitest + Testing Library + MSW             |
| Journeys      | Playwright                                 |
| Accessibility | axe in Playwright, a11y addon of Storybook |

CI: on each pull request, quality + tests + Docker image + Neon branch + previews (Pages for the front end and Storybook, a Cloud Run revision without traffic) + Playwright. On main: Alembic migrations, then deployment. GitHub authenticates to Google Cloud through Workload Identity Federation (no stored key).

## Default decisions (open to change)

- API in Python (FastAPI).
- X: simulated connector by default, real connector in an optional ticket.
- Subdomains: fanal.issoufi.fr, storybook.issoufi.fr, api.fanal.issoufi.fr.
- Sign-in with Google: done (T25); sign-up with Google waits for issue #135.
