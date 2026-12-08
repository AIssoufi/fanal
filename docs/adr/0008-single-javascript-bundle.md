# ADR 0008 : L'application web en un seul paquet JavaScript

Statut : accepté, 5 décembre 2026

## Contexte

Le build de l'application web produit un paquet JavaScript de 735 ko, 228 ko compressé, que la page de connexion charge en entier. Charger chaque page à la demande (`lazyRouteComponent` de TanStack Router) est la pratique habituelle pour l'alléger. La revue des performances du T23f l'a mesuré avec Lighthouse, sur mobile (4G lente simulée) et sur bureau (`docs/performance.md`).

## Décision

Les pages restent dans le paquet principal, sans découpage par route. Seuls les modules qu'une configuration écarte se chargent à part : les mocks de l'API en développement et le SDK de Sentry quand un DSN est défini. Les polices du premier écran sont préchargées depuis `index.html`.

## Conséquences

Le découpage faisait passer le paquet principal de 228 à 83 ko compressés, mais en une trentaine de petits fichiers, presque tous demandés dès la page de connexion, et le tableau de bord attendait son propre fichier une fois la route connue : sur mobile, la connexion tombait de 89 à 83 et le premier affichage du tableau de bord passait de 1,1 à 2,2 s. Sans découpage, avec les polices préchargées, la connexion est à 92 et le tableau de bord à 100.

Chaque nouvel écran alourdit la première visite. À revoir si le paquet grossit nettement, ou avec un rendu serveur des pages publiques : mesurer de nouveau avant de changer, comme le décrit `docs/performance.md`.
