<p align="center">
  <img src="docs/design-system/assets/Logos/fanal-mark.svg" alt="" width="64" height="64" />
</p>

<h1 align="center">Fanal</h1>

<p align="center">Write a post once, pick your accounts, check the preview, schedule it.</p>

<p align="center">
  <a href="https://github.com/AIssoufi/fanal/actions/workflows/ci.yml"><img src="https://github.com/AIssoufi/fanal/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
</p>

Fanal is a social media post scheduler, built by Adam Issoufi as a technical showcase. It runs on free tiers only (€0 a month) and aims to show three things:

- **a polished front end**: React and TypeScript, a design system with tokens and Storybook, accessible and tested;
- **a structured back end**: a typed FastAPI API, business rules isolated from the framework, a reliable job queue;
- **a clean path to production**: automatic deployment, a preview for each pull request, error tracking.

> **Status:** early development, phase 1 (foundations). The [backlog](docs/backlog.md) lists every ticket and its status.

## Features

- Compose a post for several accounts, with a character counter and a preview per network.
- Threads, media with alternative text, drafts kept between screens.
- Publish now or schedule, with a daily repeat option and automatic retries.
- Month and week calendar.
- Team roles (admin, editor, viewer), invitations, review before publishing.
- Statistics per post and per network.
- A demo workspace, Maison Lumen, reset every night.

LinkedIn publishing is real (optional). The other networks go through a simulator connector that imitates publishing and statistics.

## Tech stack

| Layer   | Tools                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------ |
| Web     | React 19, TypeScript 6, Vite 8, TanStack Router and Query, React Hook Form and Zod, vanilla-extract, Zustand |
| UI kit  | `@fanal/ui` with Storybook, `@fanal/tokens` generated from the design system                                 |
| API     | Python 3.13, uv, FastAPI, Pydantic 2, SQLAlchemy 2, Alembic                                                  |
| Data    | Postgres 16: Neon in production, Docker locally                                                              |
| Quality | ESLint, Prettier, Ruff, mypy, Vitest, Testing Library, pytest, Playwright, axe                               |
| Hosting | Cloudflare Pages and R2, Google Cloud Run and Scheduler, Neon, Resend, Sentry                                |

This is the target stack: the [backlog](docs/backlog.md) says in which ticket each piece arrives.

## Quick start

```bash
nvm use && corepack enable   # Node 22 and pnpm 9
pnpm install
pnpm dev                     # web app on http://localhost:5173, Storybook on :6006
pnpm api:dev                 # API on http://localhost:8000, Swagger on /docs (needs uv)
```

See [Getting started](docs/getting-started.md) for the prerequisites and the configuration.

## Documentation

| Topic                                                     | Language |
| --------------------------------------------------------- | -------- |
| [Getting started](docs/getting-started.md)                | English  |
| [Commands](docs/commands.md)                              | English  |
| [Tests](docs/testing.md)                                  | English  |
| [Project structure](docs/project-structure.md)            | English  |
| [Conventions](docs/conventions.md)                        | English  |
| [CI and releases](docs/ci.md)                             | English  |
| [Deployment](docs/deployment.md)                          | English  |
| [Database](docs/database.md)                              | English  |
| [Authentication](docs/authentication.md)                  | English  |
| [Posts](docs/posts.md)                                    | English  |
| [Media](docs/media.md)                                    | English  |
| [Team](docs/team.md)                                      | English  |
| [Social accounts](docs/accounts.md)                       | English  |
| [Queue of jobs](docs/queue.md)                            | English  |
| [Statistics](docs/stats.md)                               | English  |
| [Dashboard](docs/dashboard.md)                            | English  |
| [Navigation](docs/navigation.md)                          | English  |
| [Performance](docs/performance.md)                        | English  |
| [Demo](docs/demo.md)                                      | English  |
| [Architecture](docs/architecture.md)                      | French   |
| [Architecture decisions](docs/adr/README.md)              | French   |
| [Backlog](docs/backlog.md)                                | French   |
| [Design system](docs/design-system/README.md)             | French   |
| [Mockups](docs/maquettes/README.md)                       | French   |
| [Online accounts to set up](docs/setup-comptes.md)        | French   |
| [Working with the coding agent](docs/prompt-lancement.md) | French   |

## Author

[Adam Issoufi](https://github.com/AIssoufi)
