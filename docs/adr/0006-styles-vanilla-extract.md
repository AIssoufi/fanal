# ADR 0006 : Styles avec vanilla-extract

Statut : accepté, 3 décembre 2026

## Contexte

Les styles doivent utiliser les jetons du design system de façon vérifiable, gérer un thème sombre, et ne rien coûter à l'exécution. Les CSS Modules étaient l'autre option sérieuse.

## Décision

vanilla-extract : contrat de thème généré depuis tokens.json, thèmes clair et sombre, recipes pour les variantes des composants.

## Conséquences

Un jeton mal nommé casse la compilation. Aucun coût dans le navigateur. Configuration de build un peu plus lourde (plugin Vite et Storybook) que des CSS Modules.
