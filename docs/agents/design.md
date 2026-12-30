# Écarts et paquets de design

| Sujet | Fichier | Règle |
| --- | --- | --- |
| Écarts au design | issues GitHub labellisées `deviation` | Tout choix de design fait en codant, absent des maquettes ou contraire à elles, devient au moment où il est fait une issue `deviation` et `needs-designer`, sous-issue du ticket, que le designer tranche par un commentaire « Décision : » (skill `ticket-deviations`, guide du designer dans `docs/deviations/README.md`). Une décision qui change les jetons ou une règle de conception est reportée dans `docs/design-system/` par la session qui applique l'écart, dans sa pull request ; le designer met lui-même ses maquettes à jour. La skill `design-deviations` dit ce qui compte comme écart de design. |
| Paquets de design | issues GitHub labellisées `design-package` | Seuls les jetons, les règles et les fiches de composants du paquet entrent dans le dépôt, dans `docs/design-system/`, par une pull request qui ferme l'issue. Ses écrans et ses captures restent hors du dépôt, et chacun de ses tickets devient une issue. |
