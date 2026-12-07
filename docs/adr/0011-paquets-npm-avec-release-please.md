# ADR 0011 : @fanal/ui et @fanal/tokens publiés sur npm par release-please

Statut : accepté, 7 décembre 2026. Remplace « avec Changesets » dans la ligne « Publication publique sur npm possible en fin de projet, avec Changesets » de `docs/architecture.md`, et « paquets marqués private » dans sa section sur l'organisation du code.

## Contexte

Le T26 publie le kit de composants sur npm. L'architecture prévoyait Changesets, mais depuis le T02 release-please versionne déjà les quatre ensembles (web, ui, tokens, api) d'après les commits conventionnels : il écrit leurs changelogs et crée leurs releases GitHub. Les deux outils ensemble se disputeraient la version de `@fanal/ui`.

`@fanal/ui` dépend de `@fanal/tokens`, et les deux exportaient leurs sources TypeScript et vanilla-extract, qu'une application hors du dépôt ne sait pas compiler sans le plugin de vanilla-extract. Le dépôt, public, n'avait pas de licence : un paquet publié sans licence reste « tous droits réservés ».

## Décision

- release-please reste le seul outil de versions. Une release de `ui` ou de `tokens` publiera le paquet sur npm depuis la CI (T26b). Pas de Changesets.
- `@fanal/tokens` et `@fanal/ui` sont publiés tous les deux, sous le scope `@fanal`. `@fanal/ui` dépend de la version publiée de `@fanal/tokens`.
- Chaque paquet a un build de bibliothèque (Vite, `vite.package.config.ts`) : JavaScript, CSS compilé et déclarations de types dans `dist/`. Dans le dépôt, les points d'entrée restent les sources, que l'application web et Storybook compilent ; `publishConfig.exports` les remplace par ceux de `dist/` à l'emballage.
- Le build de `@fanal/ui` lit celui de `@fanal/tokens`, et non ses sources : compilé deux fois, le contrat de thème recevrait d'autres noms de variables CSS dans chaque paquet.
- Licence PolyForm Noncommercial 1.0.0 pour tout le dépôt (`LICENSE`) : usage non commercial libre (projets personnels, étude, recherche, organismes non commerciaux) ; un usage commercial demande l'accord d'Adam.
- Décisions d'Adam du 7 décembre 2026, après l'explication des licences : il ne veut pas que n'importe qui puisse copier ou revendre son travail.

## Conséquences

- `pnpm packages:check`, lancé par le job « Packages » de la CI, emballe les deux paquets, vérifie leur contenu, puis les installe avec npm dans une application hors du monorepo, qui vérifie ses types contre leurs déclarations et se construit avec Vite. Il échoue si le CSS lit une variable que le thème ne déclare pas.
- Les applications importent elles-mêmes les styles (`@fanal/tokens/theme.css`, `@fanal/ui/components.css`, `@fanal/ui/global.css`) : le build de bibliothèque de Vite ne lie pas le CSS au JavaScript.
- Les déclarations de types demandent la résolution `bundler` de TypeScript : leurs imports relatifs n'ont pas d'extension, comme les sources.
- La licence n'est pas open source au sens de l'OSI : une entreprise ne peut pas utiliser les paquets sans l'accord d'Adam. Les polices Inter et Space Grotesk gardent leur licence, la SIL Open Font License, par Fontsource.
- Rien n'est publié avant le T26b, qui demande un compte npm, l'organisation `fanal` et la publication de confiance de npm pour le workflow de release.
