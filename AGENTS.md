# Fanal, consignes pour l'agent

Fanal est une application de programmation de publications sur les réseaux sociaux, construite comme projet de démonstration technique par Adam Issoufi. La marque fictive utilisée dans les données de démo est **Maison Lumen**.

Ce fichier est relu à chaque session. Il prime sur tes habitudes par défaut.

## Sources de vérité

| Sujet | Fichier | Règle |
| --- | --- | --- |
| Écrans, textes, états | maquettes du designer, tenues hors du dépôt | Reproduire fidèlement. Le dépôt n'en garde aucune copie et, public, n'en donne jamais le lien. |
| Règles de conception | fin de `docs/design-system/README.md` | Valent pour les maquettes et le code ; elles priment sur une maquette plus ancienne. |
| Couleurs, typo, espacements | `docs/design-system/tokens.json` | Aucune valeur en dur dans le code : tout passe par les jetons. |
| Écarts au design, paquets de design | issues GitHub labellisées `deviation` et `design-package` | Tout choix de design fait en codant, absent des maquettes ou contraire à elles, devient une issue au moment où il est fait, puis le ticket continue. Détail : `docs/agents/design.md`. |
| Composants de base | `docs/design-system/components/*/README.md` | API et variantes à respecter dans `@fanal/ui`. |
| Architecture, données, API | `docs/architecture.md` | En cas de doute, ce document tranche. Une décision contraire passe par un ADR. |
| Travail à faire | issues GitHub de `AIssoufi/fanal` | Un ticket par issue, écrit en français ; plusieurs tickets avancent en même temps, chacun dans son worktree. Plus de backlog local : l'ancien `docs/backlog.md` (T01 à T30) reste lisible par `git show 0f98e40:docs/backlog.md`. |
| Décisions passées | `docs/adr/` | Lire avant de remettre un choix en question. |

## Commandes clés

```
pnpm install
pnpm dev                                  # web (5173), storybook (6006)
pnpm api:dev                              # API (8000, /docs)
pnpm exec eslint <fichiers> && pnpm exec prettier --check <fichiers>
pnpm --filter <paquet> typecheck
pnpm vitest related --run <fichiers>
pnpm api:lint && pnpm api:typecheck
pnpm api:test tests/<fichier>.py
pnpm api:types:check                      # après tout changement de route ou de schéma de l'API
```

En local, seulement ce que le changement touche : la suite complète tourne en CI.

## Travail sur un ticket

- Un worktree par ticket, sur une branche `issue-<numéro>`, jamais dans la copie principale du dépôt. Une session ne traite qu'un ticket.
- Le plan est validé avant de coder, comme le dit `docs/agents/ticket-workflow.md`.
- Une pull request par ticket, fusionnée par un commit de fusion quand la CI est verte.

## À lire avant

Ouvre le fichier quand le moment arrive, pas au début de la session.

- Commencer, reprendre, vérifier ou fusionner un ticket, écrire un commit ou une pull request : `docs/agents/ticket-workflow.md`, en entier.
- Valider le plan d'une session de ticket (session maître) : `docs/agents/plan-review.md`.
- Faire un choix de design absent des maquettes ou contraire à elles, appliquer une décision du designer, ou recevoir un paquet de design : `docs/agents/design.md`, puis la skill `design-deviations` (`.claude/skills/design-deviations/SKILL.md`).
- Écrire ou changer un écran, un composant, un style, un texte que l'utilisateur lit (e-mails de l'API compris) ou un test du front, de `packages/ui` ou de `packages/tokens` : `docs/agents/frontend.md`.
- Écrire ou changer du code de `apps/api`, une route, une table ou une migration : `docs/agents/backend.md`.
- Ajouter une dépendance ou en changer la version, ou chercher où va un fichier : `docs/agents/stack.md`.
- Lancer autre chose que les commandes ci-dessus, se connecter aux mocks, remplir la base, déployer : `docs/agents/commands.md`.

## Interdits

- Écrire un secret, un mot de passe ou une clé dans le dépôt. Utiliser `.env` (ignoré) et `.env.example` (valeurs factices).
- Activer un service payant, ou une option payante d'un service gratuit, sans accord explicite.
- Lancer `gcloud`, `wrangler` ou toute action sur un compte en ligne sans accord explicite d'Adam dans la session. Seule exception, décidée par Adam le 8 décembre 2026 et élargie aux écarts le 9 décembre (#156) : une session de ticket pousse la branche de son ticket, ouvre sa pull request et la fusionne quand la CI est verte, sans demander ; les issues de ses sous-étapes aussi, et les issues de ses écarts (`deviations.pl add`, labels compris).
- Modifier le contenu de `docs/design-system/`, sauf pour appliquer une décision du designer ou copier un paquet de design, en citant son issue dans le commit et la pull request.
- Désactiver un test, un contrôle de lint ou de type pour faire passer la CI.
- Inventer des textes d'interface absents des maquettes sans ouvrir leur écart (skill `ticket-deviations`).
