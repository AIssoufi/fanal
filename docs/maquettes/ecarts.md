# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 7 décembre 2026 | Accueil, « Commencer », colonne étroite (SbWelcome) | Une seule largeur dessinée : colonne de 320 px et code côte à côte | Sous 664 px de large à l’intérieur d’une étape (320 + 24 + 320), numéro, titre et phrase passent au-dessus du code, à 12 px (`space[3]`) ; le code prend toute la largeur | T29b, reprise. Le seuil et l’écart sont choisis en codant : le code garde au moins 320 px à côté de la colonne de gauche. |

Dernier tri : 7 décembre 2026, 9 lignes du T29b, décisions dans `decisions-6-decembre.md` (partie 11).
