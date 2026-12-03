# ADR 0001 : Monorepo avec workspaces pnpm

Statut : accepté, 3 décembre 2026

## Contexte

L'application web, le kit UI avec Storybook, les jetons et l'API doivent rester séparables plus tard sans réécriture, tout en restant simples à faire évoluer ensemble par une seule personne.

## Décision

Un seul dépôt. Workspaces pnpm pour `apps/web`, `packages/ui` et `packages/tokens`, chacun avec son package.json versionné et marqué private. L'API vit dans `apps/api` avec son propre pyproject.toml géré par uv. Pas de registre privé.

## Conséquences

Un changement qui touche le kit et l'app tient dans une seule PR. Chaque dossier peut sortir dans son propre dépôt en copiant le dossier. La CI doit gérer deux écosystèmes (Node et Python).
