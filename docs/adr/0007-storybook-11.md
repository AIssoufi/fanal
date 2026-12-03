# ADR 0007 : Storybook 11 au lieu de Storybook 8

Statut : accepté, 3 décembre 2026

## Contexte

La pile prévoyait Storybook 8 pour le kit UI. Le projet a démarré avec Vite 8, et Storybook 8 n'accepte que Vite 4 à 6.

## Décision

Storybook 11, la version courante, qui accepte Vite 8, avec les addons a11y et thèmes. Le kit UI et l'application partagent la même version de Vite.

## Conséquences

Une seule chaîne d'outils à maintenir, sur des versions qui reçoivent encore des correctifs. La configuration suit la documentation de Storybook 11, pas celle de la version 8.
