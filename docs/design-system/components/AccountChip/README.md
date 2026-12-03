# AccountChip

Puce sélectionnable qui représente un compte social : pastille du réseau, nom du compte, réseau et pseudo.

C'est un `<button>` avec `aria-pressed`. Sélectionnée, la puce prend un contour `accent` et affiche une coche. Plusieurs puces se rangent dans une grille `repeat(auto-fill, minmax(190px, 1fr))`. Le consommateur fournit le nom, le réseau, le pseudo et l'état.
