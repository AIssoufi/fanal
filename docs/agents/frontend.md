# Conventions front

- Code rangé par fonctionnalité dans `apps/web/src/features/<nom>/` (auth, compose, calendar, drafts, review, accounts, team, stats, profile, dashboard).
- Styles en `.css.ts` (vanilla-extract) avec `vars` du contrat de thème. Variantes avec `recipe`. Pas de CSS global hors reset et polices.
- Valeur d'une maquette sans jeton : prendre le jeton le plus proche (6 px → `space[2]`, 10 → `space[3]`, 18 → `space[4]`, 22 → `space[6]`, rayons 7 et 9 → `radius.sm`). Seules les épaisseurs de bordure et l'anneau de focus sont des constantes nommées (`packages/ui/src/styles/constants.ts`). Décision d'Adam du 3 décembre 2026. Une valeur sans aucune catégorie de jeton (largeur de dialogue, opacité du voile) devient une constante nommée dans le dossier de son composant.
- Thème clair par défaut, thème sombre prévu par le contrat dès le départ.
- Appels API uniquement via le client typé généré. Jamais de `fetch` dispersé dans les composants.
- Textes d'interface en français, repris mot pour mot des maquettes. Pas d'emoji.
- Accessibilité : cibles tactiles de 44 px minimum, contraste 4,5:1, focus visible, libellés sur tous les champs et boutons icône, navigation clavier complète des modales.
- Dates en UTC côté API, affichées dans le fuseau de l'utilisateur (Europe/Paris par défaut), format français.
- Tests web : pas de globals Vitest, importer `describe`, `it`, `expect` ; fichiers `*.test.tsx` à côté du composant.
