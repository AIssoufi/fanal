# Fanal

Fanal est un outil de programmation de publications pour les réseaux sociaux : on écrit une fois, on choisit ses comptes, on vérifie l'aperçu et on programme. Un fanal est une lanterne de signalisation. L'interface reprend cette idée : un fond calme et neutre, une seule couleur d'action, et une lumière ambre réservée à ce qui doit attirer l'œil.

Ce système décrit l'identité de Fanal et les composants des maquettes (création de publication, calendrier, fil de messages, tableau de bord, brouillons, comptes, statistiques).

## Voix et contenu

L'interface parle français, au vouvoiement, avec des phrases courtes et des verbes d'action.

- Boutons : verbe à l'infinitif, sans point. « Programmer », « Enregistrer le brouillon », « Ajouter une réponse ».
- Résumés : une phrase complète qui dit ce qui va se passer. « Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes. »
- États vides : dire quoi faire. « Sélectionnez au moins un compte pour voir l'aperçu. »
- Heures au format français (09 h 30 dans les phrases, 09:30 dans les cases du calendrier), dates longues dans les phrases (jeudi 10 décembre).
- Pas d'emoji dans l'interface, pas de point d'exclamation, pas de jargon (« publication » plutôt que « post » dans les libellés).
- Les données d'exemple suivent une marque fictive, Maison Lumen, atelier de luminaires. Les emplacements d'image s'écrivent [VOTRE PHOTO].

## Fondations visuelles

### Couleurs

Deux thèmes, Clair (par défaut) et Sombre. Toujours passer par les jetons, jamais par une valeur brute.

- Fonds : `ground` pour la page, `surface` pour les cartes, `surface-muted` pour les zones d'outils, `surface-sunken` pour les rails et pistes.
- Texte : `ink` pour le texte principal, `ink-soft` pour les libellés, `ink-muted` pour la méta. Tous passent 4.5:1 sur `surface` et `ground` dans les deux thèmes.
- Action : `accent` est la seule couleur d'action. Un seul bouton `accent` par zone, pour l'action que l'écran sert à faire. Texte posé dessus : `on-accent`.
- Signal : `signal` (ambre) est la lumière du fanal. Logo, bouton « Nouvelle publication » de la navigation, point de l'élément actif, avatars. Jamais pour une erreur ni un avertissement.
- Navigation : la barre latérale utilise `nav`, `nav-raised`, `nav-active`, avec `on-nav` et `on-nav-muted`.
- Alertes : `danger` sur `danger-tint` pour un dépassement de limite, `danger-strong` et `warning` pour les jauges. Seule exception : `danger-strong` est le fond du bouton Danger, avec `on-danger-strong` dessus.
- Réseaux : `net-facebook`, `net-linkedin`, `net-youtube`, `net-tiktok`, `net-x`, avec `on-network` pour l'abréviation.

`border-strong` en thème clair reste sous 3:1 sur `surface` (valeur reprise des maquettes). Un champ ou un bouton secondaire doit donc toujours avoir un libellé visible qui l'identifie.

### Typographie

Deux familles hébergées sur Google Fonts : Space Grotesk pour le titrage (`display`), Inter pour tout le reste (`sans`).

- `display-xl` : titre de page, un seul par écran.
- `display-lg` : chiffres clés. `display-md` : titre de dialogue. `wordmark` : le nom Fanal.
- `title` : titre de carte. `body-lg` : texte rédigé par l'utilisateur. `body` : texte courant et boutons (en graisse 600).
- `label`, `caption`, `micro` : libellés, méta, cases du calendrier.

### Espacements, rayons, ombres

- Grille de 4 px : `space-1` à `space-10`. Cartes : `space-6` à l'horizontale, `space-5` entre cartes. Page : `space-8` en haut, `space-10` sur les côtés.
- Rayons : `radius-md` pour les contrôles, `radius-lg` pour les puces et l'éditeur, `radius-xl` pour les cartes, `radius-2xl` pour les dialogues, `radius-full` pour les filtres, onglets et compteurs.
- L'interface est plate : contours `border` plutôt qu'ombres. Deux ombres seulement : `shadow-raised` (segment sélectionné) et `shadow-dialog` (fenêtre au dessus d'un voile, publication tenue pendant un déplacement).

### Mise en page

- Écrans pleine page : barre latérale (`sidebar-width`) à gauche, contenu fluide à droite. Sous 780 px, la barre latérale passe au dessus du contenu.
- Colonnes en flex avec retour à la ligne : contenu principal environ 3/5, colonne latérale environ 2/5.
- Tableaux et calendrier larges : dans une boîte avec défilement horizontal.
- Hauteur minimale des cibles cliquables : `control-lg` (44 px).

## Iconographie

Icônes au trait, dessinées sur une grille de 24 px, trait de 1,8 à 2,2 px, extrémités et jointures arrondies, en `currentColor`. Les SVG sont dans le groupe d'assets Icônes. Une icône seule dans un bouton porte toujours un `aria-label`.

Les réseaux sociaux ne sont jamais représentés par leur logo officiel : on utilise une pastille carrée arrondie (`NetworkBadge`) avec une abréviation (f, in, YT, TT, X) sur la couleur du réseau, toujours accompagnée du nom du réseau quelque part dans le composant.

Le logo Fanal est une lanterne au trait avec une flamme pleine en `signal`. Il est dans le groupe Logos.

## Composants

Les composants sont des classes CSS (`components/bundle.css`, préfixe `fn-`) bâties sur les jetons. Il n'y a pas de bibliothèque JavaScript : chaque composant est du HTML sémantique (vrais `<button>`, `<a href>`, `<input>` avec `<label>`).

| Composant | Rôle |
| --- | --- |
| Button | Action principale, secondaire ou discrète |
| IconButton | Action sur une icône seule (barre d'outils, fermer) |
| TextField | Champ avec libellé (texte, date, heure, zone de texte) |
| AccountChip | Compte social sélectionnable |
| NetworkBadge | Pastille d'un réseau |
| StatusPill | État d'une publication : publiée, programmée, brouillon |
| SegmentedControl | Choix exclusif court (mode de publication, vue mois ou semaine) |
| CharCounter | Compteur de caractères par réseau, avec jauge |
| Card | Conteneur de section |
| NavItem | Élément de la barre latérale |

Les autres composants (liste déroulante, case à cocher, notification, encadré, fenêtre de dialogue, avatar, squelette de chargement) vivent dans le kit `@fanal/ui`. Son Storybook fait référence : une maquette utilise ce qui y existe, et un composant qui manque s’y ajoute, avec sa story, avant d’être dessiné.

## Accessibilité

- Contraste du texte 4.5:1 dans les deux thèmes (3:1 au dessus de 24 px).
- Couleurs à distinguer : elles diffèrent aussi en clarté, et un état n'est jamais porté par la couleur seule (les brouillons ont un contour pointillé et le mot « Brouillon »).
- Focus clavier visible : anneau de 2 px en `accent` décalé de 2 px. Sur un fond `nav`, l’anneau prend l’`accent` du thème sombre (#4FBFAE), seul à dépasser 3:1 sur ce fond ; quand un bord arrondi ou un cadre le couperait, il se trace à l’intérieur du contrôle.
- Texte sélectionné sur un fond `nav` : fond `accent` et texte `on-accent` du thème clair (#0F6B60 et #FFFFFF, 6,4:1), dans les deux thèmes. Le couple du thème sombre n'y sert pas : Safari assombrit toute sélection opaque et ramène son contraste à 3,5:1.
- Sélections : `aria-pressed` sur les boutons bascule, `aria-current="page"` dans la navigation.
- Nom d’un contrôle : il contient les mots que le contrôle affiche (WCAG 2.5.3). Quand l’écran abrège un mot ou le remplace par un signe (« lun. 18 », le point d’un jour), le nom le dit en entier : « lundi 18 janvier, 1 publication ».

## Règles de conception

Ajoutées le 6 décembre 2026, après la comparaison des maquettes avec le code. Elles s’appliquent aux maquettes comme au code ; en cas de doute, elles priment sur une maquette plus ancienne.

### Valeurs

- Toute couleur, taille, marge, rayon ou style de texte vient de `tokens.json`. Une valeur absente prend le jeton le plus proche ; si aucun ne convient, on ajoute un jeton ici d’abord. Le script `docs/maquettes/check_tokens.py` vérifie les maquettes.
- Échelle des marges : 4 à 40 px. 40 px (`space-10`) est la plus grande marge, pages de lecture comprises.
- Les icônes ont un trait de 1,8.

### Tailles selon l’écran

| Élément | Ordinateur et tablette | Téléphone (moins de 768 px) |
| --- | --- | --- |
| Bouton avec texte, champ, liste déroulante, ligne de menu | `control-lg` (44 px) | `control-xl` (48 px) |
| Bouton icône, action d’une notification, lien de texte | `control-lg` (44 px) | `control-lg` (44 px) |
| Texte saisi dans un champ | `body` (14 px) | `field-touch` (16 px) |
| Rond d’icône d’un dialogue ou d’un état vide | 44 px | 44 px |
| Pastille de réseau | `badge-md` dans les listes et cartes, `badge-sm` dans les lignes compactes, `badge-xs` dans le calendrier | idem |

### États d’une publication

| État | Fond | Texte |
| --- | --- | --- |
| Brouillon | `surface`, contour pointillé `draft-border` | `ink-soft` |
| À valider | `warning-tint` | `on-warning-tint` |
| Modifications demandées | `surface`, contour pointillé `draft-border` | `ink-soft` (c’est un brouillon) |
| Programmée | `accent-tint` | `on-accent-tint` |
| Publiée | `ground` | `ink-muted` |
| Échec | `danger-tint` | `danger` |

`signal` reste la lumière de la marque : jamais un état.

### Danger

Texte en `danger`, fond en `danger-tint`, bordure en `danger-border`. `danger-strong` sert aux jauges et aux contours de champ en erreur, jamais au texte.

Deux boutons, deux moments d’une même action destructrice :

- **Danger contour** ouvre l’action depuis une page ou un panneau : « Se déconnecter », « Déconnecter », « Quitter la démo ». Il sert aussi d’option destructrice dans une fenêtre dont l’action principale est sûre. Texte `danger`, bordure `danger-border`, fond `surface`, `danger-tint` au survol.
- **Danger** la confirme, à droite du pied d’une fenêtre de confirmation, à la place du bouton principal : « Supprimer », « Oui, déconnecter », « Devenir rédacteur ». Fond `danger-strong`, texte `on-danger-strong`, fond `danger` au survol.

Jamais de Danger sans confirmation, jamais deux boutons de danger côte à côte, jamais un bouton principal `accent` dans la même fenêtre qu’un Danger.

### Fenêtres de dialogue et panneaux

- En-tête aligné à gauche, avec une croix de fermeture ; pas de ligne sous l’en-tête.
- Boutons du pied alignés à droite : l’action principale à droite, l’action secondaire à sa gauche.
- Sur téléphone, le dialogue s’ouvre en panneau depuis le bas. Il garde la croix à droite du titre, nommée « Fermer » pour les lecteurs d’écran (jamais le mot affiché sur sa propre ligne), et le filet `surface-sunken` au-dessus des boutons.
- Une confirmation ne s’affiche que pour une action qu’on ne peut pas défaire simplement (supprimer, se retirer ses propres droits, déconnecter un compte).

### Retours

- Notification en bas à droite sur ordinateur, en haut sur téléphone ; elle disparaît après 5 secondes, sauf si elle porte « Réessayer » ou « Fermer » ; « Annuler » ne la retient pas.
- Chargement : squelettes en `surface-sunken`, qui pulsent ; la marque de chargement tourne. Les deux s’arrêtent quand l’utilisateur demande moins d’animations.
- Un texte coupé sur plusieurs lignes finit par des points de suspension (utilitaire `lineClamp` du kit).

### Rédaction

- Vouvoiement, phrases courtes, pas d’emoji, verbes à l’infinitif sur les boutons.
- Fanal ne connaît pas le genre des personnes. Les rôles gardent leur nom (« Administrateur », « Rédacteur », « Lecteur ») et les phrases évitent l’accord : « Un e-mail prévient Hugo », pas « Hugo est prévenu ».
- Fanal n’a pas de champ prénom : on écrit le nom complet (« Bonjour Hugo Martin, »), jamais un prénom deviné.
- Heures « 09 h 30 », dates « jeudi 10 décembre » ; espaces insécables avant « : ; ! ? » et dans les guillemets « ».

