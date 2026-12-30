# Project structure

A pnpm monorepo: each app and package has its own folder, dependencies and version, so it can leave the repository without a rewrite ([ADR 0001](adr/0001-pnpm-monorepo.md)).

```
fanal/
├── .claude/skills/          skills of the coding agent, such as design-deviations
├── .github/workflows/       CI, release-please, deployment, previews and Neon branches, see ci.md
├── apps/
│   ├── web/                 @fanal/web: React app built with Vite
│   │   ├── e2e/             Playwright user journeys, with the mockup copy and helpers they share
│   │   ├── playwright.config.ts  runs the journeys against the production build
│   │   ├── vite-plugins/    plugins of the build: fonts of the first screen preloaded, see performance.md
│   │   └── src/
│   │       ├── api/         typed API clients, generated types (schema.d.ts), data layer settings, session and its renewal (session/)
│   │       ├── App/         root component: data layer, router, error boundary and toasts
│   │       ├── components/  layouts and navigation, phone menu, error pages, toasts
│   │       ├── constants/   settings shared by the app, such as the locale and time zone
│   │       ├── features/    one folder per feature, with its screens, rules and hooks: auth (sign-in and sign-up)
│   │       ├── hooks/       hooks shared by the pages: tab title, toasts, network state
│   │       ├── mocks/       mocks of the API (MSW) for development and tests, demo data, sign-in (auth/)
│   │       ├── monitoring/  error tracking with Sentry, loaded only with a DSN
│   │       ├── router/      routes of the screen index, typed by TanStack Router
│   │       ├── styles/      media queries of the tablet and desktop layouts
│   │       └── test/        test setup and helpers: router, query client, axe, network, session
│   └── api/                 FastAPI app, Python project managed by uv
│       ├── Dockerfile       production image for Cloud Run, see deployment.md
│       ├── alembic.ini      settings of the migrations, see database.md
│       ├── migrations/      Alembic environment and migrations (versions/)
│       ├── openapi.json     OpenAPI document, written by `pnpm api:types`
│       ├── src/fanal/
│       │   ├── domain/      entities and pure business rules: statuses, roles, post state machine, daily posts, password, sign-in and time zone rules
│       │   ├── application/ use cases, one module per action, with their interfaces (auth/ports.py): auth, profile, e-mails, jobs, publishing
│       │   ├── adapters/    database (models, repositories, demo data), security (Argon2id, JWT, callers of `/internal`), error tracking, storage, e-mail (logs, Resend), alarm of the dispatcher (Cloud Tasks), network connectors
│       │   ├── api/         routers, schemas, dependencies, problem details, authentication (auth/), profile (profile/, `/me`), Cloud Scheduler (internal/)
│       │   ├── composition.py what the API and the command line build from the settings: Simulator, callers of `/internal`
│       │   └── cli.py       command line `fanal`: `seed` writes the demo workspace, `dispatch` runs the due jobs
│       └── tests/           pytest suites, mirroring src/fanal/
├── packages/
│   ├── tokens/              @fanal/tokens: theme generated from the design tokens, published on npm
│   │   ├── scripts/         generator: reads tokens.json, writes src/generated/
│   │   ├── src/             theme contract, light and dark themes, fonts
│   │   └── vite.package.config.ts  build of the published package (dist/), with tsconfig.package.json
│   └── ui/                  @fanal/ui: base components and Storybook, published on npm
│       ├── .storybook/      Storybook settings: interface theme, tab titles, sidebar order, themes toolbar, a11y addon
│       ├── vite.package.config.ts  build of the published package (dist/), from the build of @fanal/tokens
│       └── src/
│           ├── components/  one folder per component, with its test and stories
│           ├── constants/   networks, character limits and post states shared by components
│           ├── docs/        documentation pages of the Storybook (MDX): Accueil, foundations generated from tokens.json, guides from the README of the design system, and the page of each component
│           ├── stories/     backdrops and frame heights shared by the stories, such as the dark sidebar
│           ├── styles/      reset, global styles, border widths, font weights, hidden text
│           └── utils/       helpers shared by several components
├── AGENTS.md                instructions of the coding agents, imported by CLAUDE.md; the rest is in docs/agents/
├── docs/                    documentation, design system, designer's guide to the deviations, ADRs, screenshots of the README
├── infra/                   Deployment scripts: Google Cloud setup, API, Pages, Scheduler, Cloud Tasks, domain, Neon branches
├── scripts/
│   └── npm-packages/        `pnpm packages:check` packs the npm packages and builds an app with them; `pnpm packages:publish` publishes them, see ci.md
├── LICENSE                  PolyForm Strict 1.0.0, for the whole repository and the npm packages
├── docker-compose.yml       local Postgres 16
├── eslint.config.js         ESLint for every workspace
├── release-please-config.json  release components, with .release-please-manifest.json
├── tsconfig.base.json       TypeScript options shared by every workspace
└── vitest.config.ts         runs the tests of every workspace and of scripts/
```

## Layers of the API

Each layer depends only on the ones above it in the tree. The domain never imports FastAPI or SQLAlchemy; use cases receive repositories, clock and publisher through interfaces. Details in [Architecture](architecture.md).
