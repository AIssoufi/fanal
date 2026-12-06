# StatusPill

État d’une publication, en deux formes : l'évènement du calendrier (`fn-status`) et l'étiquette courte (`fn-tag`).

- **Publiée** : fond `ground`, texte `ink-muted`.
- **Programmée** : fond `accent-tint`, texte `on-accent-tint`.
- **Brouillon** : fond `surface`, contour pointillé `draft-border`.
- **À valider** : fond `warning-tint`, texte `on-warning-tint`.
- **Modifications demandées** : comme Brouillon, avec ce libellé.
- **Échec** : fond `danger-tint`, texte `danger`.

L'état est toujours écrit en toutes lettres : la couleur et le pointillé ne font que le renforcer.
