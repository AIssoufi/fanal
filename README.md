<p align="center">
  <img src="docs/design-system/assets/Logos/fanal-mark.svg" alt="" width="64" height="64" />
</p>

<h1 align="center">Fanal</h1>

<p align="center">Write a post once, pick your accounts, check the preview, schedule it.</p>

<p align="center">
  <a href="https://fanal.issoufi.fr">Live app</a> ·
  <a href="https://storybook.issoufi.fr">Storybook</a> ·
  <a href="https://api.fanal.issoufi.fr/docs">API documentation</a>
</p>

<p align="center">
  <a href="https://github.com/AIssoufi/fanal/actions/workflows/ci.yml"><img src="https://github.com/AIssoufi/fanal/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
</p>

Fanal is a social media post scheduler, built by Adam Issoufi as a technical showcase. It runs on free tiers only (€0 a month) and aims to show three things:

- **a polished front end**: React and TypeScript, a design system with tokens and Storybook, accessible and tested;
- **a structured back end**: a typed FastAPI API, business rules isolated from the framework, a reliable job queue;
- **a clean path to production**: automatic deployment, a preview for each pull request, error tracking.

> **Status:** every screen of the four phases runs, with the API, the database and the queue. Each push to `main` deploys it to [fanal.issoufi.fr](https://fanal.issoufi.fr), with its [Storybook](https://storybook.issoufi.fr), and each pull request gets a preview ([Deployment](docs/deployment.md)). The [GitHub issues](https://github.com/AIssoufi/fanal/issues) list every ticket and its status.

## Features

Every network is simulated: nothing is published for real on Facebook, LinkedIn, YouTube, TikTok or X. A connector, the Simulator, imitates their publishing and their statistics.

- Compose a post for several accounts, with a character counter and a preview per network.
- Threads, media with alternative text, drafts kept between screens.
- Publish now or schedule, with a daily repeat option and automatic retries.
- Month and week calendar.
- Team roles (admin, editor, viewer), invitations, review before publishing.
- Statistics per post and per network.
- Layouts for desktop, tablet and phone.
- A demo workspace, Maison Lumen, reset every night.

## Screenshots

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="Dashboard: posts of the day and of the week, posts to review, an account to reconnect" />
</p>
<p align="center">
  <img src="docs/screenshots/compose.png" alt="Editor: a post for Facebook and LinkedIn, with its Facebook preview and a character counter per network" width="49%" />
  <img src="docs/screenshots/calendar.png" alt="Month calendar of December, with scheduled, published, failed and draft posts" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/dashboard-phone.png" alt="Dashboard on a phone, with the tab bar" width="260" />
</p>

The demo workspace, Maison Lumen, as the API mocks serve it on 3 December 2026, the date of the mockups.

## Architecture

The architecture once deployed:

```mermaid
flowchart LR
  WEB["React app<br/>Cloudflare Pages"] -- REST --> API["FastAPI API<br/>Google Cloud Run"]
  API -- SQL --> DB[("Postgres, Neon<br/>data and job queue")]
  WEB -- "direct upload, signed URL" --> R2["Cloudflare R2<br/>images and videos"]
  TASKS["Cloud Tasks<br/>at the time of each job"] -- "POST /internal/dispatch" --> API
  SCHED["Cloud Scheduler<br/>each hour"] -- "POST /internal/dispatch" --> API
  API -- publishes --> NETWORKS["Simulator<br/>stands for every network"]
  API -- e-mails --> MAIL["Resend"]
```

The browser talks to the API only, the one part that reaches the database. Media go straight to R2 through a URL that the API signs. At the time of each job, Cloud Tasks wakes the dispatcher of the API, which publishes the due posts and sends the e-mails; Cloud Scheduler calls it each hour as a safety net ([ADR 0009](docs/adr/0009-dispatcher-woken-at-job-time.md)). The [architecture](docs/architecture.md) gives the details, and the [decisions](docs/adr/README.md) their reasons.

## Tech stack

| Layer   | Tools                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------ |
| Web     | React 19, TypeScript 6, Vite 8, TanStack Router and Query, React Hook Form and Zod, vanilla-extract, Zustand |
| UI kit  | `@fanal/ui` with Storybook, `@fanal/tokens` generated from the design system                                 |
| API     | Python 3.13, uv, FastAPI, Pydantic 2, SQLAlchemy 2, Alembic                                                  |
| Data    | Postgres 16: Neon in production, Docker locally                                                              |
| Quality | ESLint, Prettier, Ruff, mypy, Vitest, Testing Library, pytest, Playwright, axe                               |
| Hosting | Cloudflare Pages and R2, Google Cloud Run and Scheduler, Neon, Resend, Sentry                                |

The hosting row is where Fanal runs: see [Deployment](docs/deployment.md).

## Try it online

- [fanal.issoufi.fr](https://fanal.issoufi.fr): « Essayer la démo » opens Visiteur Démo, an editor of the Maison Lumen workspace, without an account. Visitors share it, and it comes back each night ([Demo](docs/demo.md)).
- [storybook.issoufi.fr](https://storybook.issoufi.fr): the components of `@fanal/ui`, with their variants.
- [api.fanal.issoufi.fr/docs](https://api.fanal.issoufi.fr/docs): every route of the API, its examples and its errors, in Swagger.

## Quick start

```bash
nvm install && nvm use       # Node 26
npm install --global "$(node -p 'require("./package.json").packageManager')"   # pnpm 9
pnpm install
pnpm dev                     # web app on http://localhost:5173, Storybook on :6006
pnpm api:dev                 # API on http://localhost:8000, Swagger on /docs (needs uv)
```

In development, the web app answers its API requests with mocks: sign in with `camille@maisonlumen.fr` and `Lanterne2026`, the demo account. See [Getting started](docs/getting-started.md) for the prerequisites, the configuration and the real API.

## Checks

Locally, run targeted checks: lint and format of the changed files, the typecheck of the changed package, `pnpm vitest related --run <files>`, the touched Playwright spec alone, and a build only when the change can break it. The full suites run in the [CI](docs/ci.md) on every pull request. Outside the CI, Vitest takes 2 workers at most and Playwright 1. [Tests](docs/testing.md#where-they-run) gives the commands.

## Documentation

| Topic                                                 | Language |
| ----------------------------------------------------- | -------- |
| [Getting started](docs/getting-started.md)            | English  |
| [Commands](docs/commands.md)                          | English  |
| [Tests](docs/testing.md)                              | English  |
| [Project structure](docs/project-structure.md)        | English  |
| [Conventions](docs/conventions.md)                    | English  |
| [CI and releases](docs/ci.md)                         | English  |
| [Deployment](docs/deployment.md)                      | English  |
| [Database](docs/database.md)                          | English  |
| [Authentication](docs/authentication.md)              | English  |
| [Account deletion](docs/account-deletion.md)          | English  |
| [Posts](docs/posts.md)                                | English  |
| [Media](docs/media.md)                                | English  |
| [Team](docs/team.md)                                  | English  |
| [Social accounts](docs/accounts.md)                   | English  |
| [Queue of jobs](docs/queue.md)                        | English  |
| [E-mails](docs/emails.md)                             | English  |
| [Statistics](docs/stats.md)                           | English  |
| [Dashboard](docs/dashboard.md)                        | English  |
| [Navigation](docs/navigation.md)                      | English  |
| [Performance](docs/performance.md)                    | English  |
| [Demo](docs/demo.md)                                  | English  |
| [Architecture](docs/architecture.md)                  | English  |
| [Architecture decisions](docs/adr/README.md)          | English  |
| [Online accounts to set up](docs/online-accounts.md)  | English  |
| [Working with the coding agent](docs/coding-agent.md) | English  |
| [Tickets](https://github.com/AIssoufi/fanal/issues)   | Both     |
| [Design system](docs/design-system/README.md)         | French   |
| [Mockups](docs/maquettes/README.md)                   | French   |
| [Design deviations](docs/deviations/README.md)        | French   |

## Author

[Adam Issoufi](https://github.com/AIssoufi)

## License

Fanal is under the [PolyForm Strict License 1.0.0](LICENSE). In short:

- **You may** read the code, download it and run it, for any noncommercial purpose: to study it or to try it, for example.
- **You may not** change it, publish it again or sell it, in whole or in part, without the agreement of the author, [Adam Issoufi](https://github.com/AIssoufi).

The UI kit and its tokens, `@fanal/ui` and `@fanal/tokens`, are published on npm under the same license ([npm packages](docs/ci.md#npm-packages)). The Inter and Space Grotesk fonts are the work of others and keep their own license, the [SIL Open Font License](https://openfontlicense.org).

This summary does not replace the license: its text alone counts.
