# Pile technique et organisation du dépôt

## Pile technique

- Node LTS (26), pnpm 9 (workspaces), TypeScript strict.
- Front : React 19, Vite, TanStack Router, TanStack Query, React Hook Form + Zod, vanilla-extract, Zustand, MSW, Vitest, Testing Library, Playwright, axe.
- Storybook 11 dans `packages/ui` (ADR 0007 : Storybook 8 n'accepte pas Vite 8).
- API : Python 3.13, uv, FastAPI, Pydantic v2, SQLAlchemy 2 (async, psycopg 3), Alembic, pytest, Ruff, mypy.
- Base : Postgres 16 (Neon en ligne, conteneur Docker en local et en CI).

Avant d'ajouter une dépendance absente de cette liste, explique pourquoi dans le plan du ticket.

- TypeScript reste en 6.0 : typescript-eslint 8 n'accepte pas encore TypeScript 7.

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
docs/                design system, architecture, ADR
```
