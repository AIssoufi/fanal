# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 6 décembre 2026 | Éditeur, zone du texte (Main) | Contour de focus du navigateur sur la zone du texte, en `accent` (`outline-color`) | Anneau de focus autour de tout le cadre de l'éditeur, barre d'outils et médias compris : 2 px `accent`, décalé de 2 px, comme autour d'un champ ; la zone du texte n'en a plus | Correctif demandé par Adam. Le cadre arrondit et rogne son contenu : du contour de la zone du texte ne restaient que deux traits, en haut et en bas. |

Dernier tri : 6 décembre 2026, 13 lignes des T27b à T27e, décisions dans `decisions-6-decembre.md` (partie 7).
