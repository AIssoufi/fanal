# ADR 0001: Monorepo with pnpm workspaces

Status: accepted, 3 December 2026

## Context

The web app, the UI kit with Storybook, the tokens and the API must stay separable later without a rewrite, while staying simple for one person to change together.

## Decision

A single repository. pnpm workspaces for `apps/web`, `packages/ui` and `packages/tokens`, each with its own versioned package.json, marked private. The API lives in `apps/api` with its own pyproject.toml, managed by uv. No private registry.

## Consequences

A change that touches both the kit and the app fits in one pull request. Each folder can leave for its own repository by copying the folder. The CI has to handle two ecosystems (Node and Python).
