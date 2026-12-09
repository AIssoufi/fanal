# Storybook de Fanal UI : refonte

Maquettes : page « Storybook » du canevas, fichiers `Sb*.dc.html` de ce dossier. Ressources : `docs/design-system/assets/storybook/`. Ticket : T29 de `docs/backlog.md`.

Objectif : que storybook.issoufi.fr présente le kit comme un vrai design system, aux couleurs de Fanal : icône et logo propres, page d’accueil, pages de fondations générées depuis `tokens.json`, une page de documentation complète par composant, navigation rangée en français.

## Maquettes

| Fichier | Ce qu’elle montre |
| --- | --- |
| SbWelcome.dc.html | Interface habillée (barre latérale, barre d’outils) et page d’accueil |
| SbColors.dc.html | Fondations, Couleurs : nuancier généré depuis `tokens.json` |
| SbTypography.dc.html | Fondations, Typographie : familles et échelle générées depuis `tokens.json` |
| SbButtonDocs.dc.html | Modèle de page d’un composant, sur Button |
| SbStory.dc.html | Une story seule, avec la barre d’outils et le panneau Contrôles |
| SbBrand.dc.html | Icône d’onglet, logo, image d’aperçu des liens, valeurs du thème de l’interface |

Les extraits de code et les noms de propriétés des maquettes sont des exemples : le code suit l’API réelle des composants. Les textes, eux, sont à reprendre tels quels.

## Ressources fournies

Dans `docs/design-system/assets/storybook/`, servies à la racine du site par `staticDirs` :

| Fichier | Usage |
| --- | --- |
| `favicon.svg` | Icône d’onglet (navigateurs récents) |
| `favicon-32.png` | Icône d’onglet de repli |
| `favicon.ico` | 16, 32 et 48 px, pour les clients qui demandent `/favicon.ico` sans lire la page |
| `apple-touch-icon.png` | Écran d’accueil iOS, 180 × 180 |
| `brand-on-dark.svg` | Logo de la barre latérale, dans le `brandTitle` en HTML, texte vectorisé |
| `brand-on-light.svg` | Logo sur fond clair (pages de documentation si besoin) |
| `og-image.png` | Aperçu des liens partagés, 1200 × 630 |

## Interface (manager)

`packages/ui/.storybook/manager.ts` : un thème `create()` de `storybook/theming`, appliqué avec `addons.setConfig({ theme })`. Valeurs : tableau « Thème de l’interface Storybook » de SbBrand. Base sombre, barre latérale `nav`, élément choisi en `accent`, onglet actif souligné en `signal`, polices Inter et monospace système. Le logo et la version passent par un `brandTitle` en HTML, sans `brandImage`. La barre latérale n’a pas de pied ; le lien « Application » est dans la barre d’outils, à droite, et s’ouvre dans un nouvel onglet.

Textes de l’interface : ce que Storybook dessine lui-même reste en anglais (recherche, onglets du panneau, colonnes des contrôles, infobulles) ; Storybook 11 n’a pas de traduction. Tout ce que nous écrivons est en français.

`packages/ui/.storybook/manager-head.html` :
- icônes : `favicon.svg` (type `image/svg+xml`), `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png`. L’icône par défaut de Storybook ne doit apparaître nulle part, ni dans l’onglet, ni à `/favicon.svg`, ni à `/favicon.ico` ;
- `meta name="description"` : « Le kit d’interface de Fanal : jetons, composants React et règles de conception, en thème clair et sombre. » ;
- `og:title` « Fanal UI », `og:description` (même texte), `og:image` en adresse absolue `https://storybook.issoufi.fr/og-image.png`, `og:type` website, `twitter:card` summary_large_image ;
- `meta name="theme-color"` `#15181C` ;
- titres d’onglet : « Accueil – Fanal UI », « Button · Principal – Fanal UI ». Storybook écrit « … ⋅ Storybook » : un petit script remplace ce suffixe par « – Fanal UI » à chaque changement du titre (MutationObserver sur `title`).
- Polices Inter chargées comme dans l’app, pour que l’interface ne retombe pas sur la police système.

## Navigation

Titres en français pour les groupes, noms des composants inchangés (ce sont les noms importés dans le code). Ordre fixé par `options.storySort` :

```
Accueil
Fondations : Couleurs, Typographie, Espacements et rayons, Icônes, Logo
Guides : Règles de conception, Accessibilité
Composants
  Actions : Button, IconButton, SegmentedControl
  Formulaires : Field, TextField, TextArea, CharCounter, CharMeter
  Retours : Banner, Callout, Toast, Spinner, Dialog
  Données : Card, StatusPill, NetworkBadge, AccountChip, CalendarEvent
  Navigation : NavItem
```

- `Fondations/Tokens`, `Fondations/Icon` et `Fondations/LogoMark` deviennent les pages Couleurs, Typographie, Espacements et rayons, Icônes et Logo.
- Chaque composant : `title: 'Composants/<Groupe>/<Nom>'`, tag `autodocs` (entrée « Documentation »), stories nommées en français avec `name`. Button : « Principal », « Secondaire », « Discret », « Téléphone », « Signal », « Pointillé », « Danger », « Danger contour », « Chargement », « Désactivé ». Les noms des autres composants sont ceux validés en partie 9 de `decisions-6-decembre.md`. Les noms d’export restent en anglais.
- Un composant sans story aujourd’hui (Field) en reçoit une, ou sort de la liste ; le nombre de composants affiché sur l’accueil est calculé, pas écrit à la main.

## Pages

Documentation : ajouter `@storybook/addon-docs` à la même version que `storybook`, et les fichiers `.mdx` au motif `stories` de `main.ts`. Les pages sont en clair, quel que soit le thème choisi pour les stories.

1. **Accueil** (`Accueil.mdx`) : SbWelcome, textes exacts. Bandeau sombre (titre, phrase, quatre pastilles, deux boutons, aperçu de composants réels), « Commencer » en trois étapes avec code, « Fondations » en quatre cartes cliquables, « Composants » en cartes par groupe avec leur nombre, « Principes », pied avec version, date de mise à jour et liens (Application, Documentation de l’API, Dépôt GitHub). Version lue dans `packages/ui/package.json`.
2. **Couleurs** : SbColors. Générée depuis `tokens.json`, groupes du tableau de la maquette ; chaque carte montre la valeur claire à gauche, sombre à droite, le nom, `vars.color.<nom>`, les deux valeurs et l’usage (deux lignes au plus).
3. **Typographie** : SbTypography. Familles, puis chaque style (nom, taille / interligne · graisse, exemple dans le style, usage), générés depuis `tokens.json`.
4. **Espacements et rayons** : même gabarit ; une barre par marge (`space-*`), un carré par rayon, la valeur et l’usage.
5. **Icônes** : grille de toutes les icônes du kit, nom sous chacune, recherche par nom ; taille et trait en tête de page.
6. **Logo** : marque sur fond clair et sombre, tailles minimales, espace autour, fichiers.
7. **Règles de conception** : la section « Règles de conception » de `docs/design-system/README.md`, importée telle quelle (pas de copie à maintenir).
8. **Accessibilité** : ce que garantit le kit (cibles, contraste, focus, test axe de chaque story) et comment le vérifier.

## Page d’un composant

Modèle commun (SbButtonDocs), par une page de documentation partagée (`parameters.docs.page`) :

1. fil d’Ariane « Composants / <Groupe> » ;
2. nom, pastilles d’état (« Stable », « axe : 0 violation ») ;
3. description en français, tirée de `parameters.docs.description.component` (les commentaires du code restent en anglais) ;
4. liens : code source, maquette, fiche du design system ; un lien sans cible n’apparaît pas ;
5. aperçu de la story principale, fond `ground`, 200 px de haut au moins ; barre de 44 px avec « Thème clair » ou « Thème sombre » et le bouton « Afficher le code » (« Masquer le code » une fois ouvert). Le code s’ouvre dans notre propre bloc, sous la barre : fond `nav`, retour à la ligne, bouton « Copier » qui affiche « Copié » 2 secondes ; si la copie échoue, il affiche « Copie impossible » 2 secondes, avec la même icône et la même couleur (`on-nav-muted`, `on-nav` au survol), et le code du bloc est sélectionné pour que Ctrl+C ou Cmd+C suffise ;
6. « Variantes » : toutes les stories du composant en grille, tuiles de 96 px de haut au moins, marge de 8 px ;
7. « Usage » : deux encadrés « À faire » (fond `accent-tint`) et « À éviter » (fond `danger-tint`), tirés de `parameters.docs.usage` ;
8. « Accessibilité » : liste tirée de `parameters.docs.a11y` ;
9. « Propriétés » : tableau des propriétés en français (colonnes « Nom », « Type », « Par défaut », « Description »), écrit par nous à partir des `argTypes` du composant ; pas le bloc `ArgTypes` de Storybook, dont les colonnes sont en anglais ;
10. « Jetons utilisés » : liste tirée de `parameters.docs.tokens`.

Textes de Button : ceux de la maquette. Pour les autres composants, les textes d’usage et d’accessibilité se rédigent à partir de leur fiche (`docs/design-system/components/*/README.md`) et des maquettes de l’app ; ils sont listés dans la PR pour relecture.

## Story seule

SbStory : fond du canevas `ground`, composant centré par défaut (`layout: 'centered'`), panneau en bas avec les onglets de Storybook (« Controls », « Actions », « Interactions », « Accessibility » avec le nombre de violations). Le menu des thèmes de la barre d’outils affiche « Clair » ou « Sombre », avec une icône soleil ou lune, et rien d’autre : pas de « Clair theme ». Si `addon-themes` ne le permet pas, un `globalTypes.theme` de la barre d’outils (deux éléments titrés, `dynamicTitle`) et un décorateur qui pose la classe du thème le remplacent.

## Critères d’acceptation

- `pnpm --filter @fanal/ui build` produit le site ; aucune story ne casse le test axe.
- L’onglet montre l’icône Fanal et « … – Fanal UI » ; un lien partagé montre `og-image.png`. Vérifié sur le site déployé (aperçu de la PR, puis storybook.issoufi.fr) : `/favicon.svg`, `/favicon-32.png` et `/favicon.ico` renvoient l’icône Fanal, jamais celle de Storybook.
- La navigation suit l’ordre ci-dessus, en français ; l’accueil s’ouvre par défaut.
- Couleurs, typographie, espacements et rayons changent seuls quand `tokens.json` change.
- Chaque composant a sa page « Documentation » complète selon le modèle.
- Tout écart avec ces maquettes est ouvert en issue GitHub labellisée `deviation`, sous-issue du ticket (skill `ticket-deviations`).
