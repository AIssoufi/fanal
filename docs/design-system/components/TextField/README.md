# TextField

Champ de saisie avec son libellé visible au dessus, pour le texte, la date, l'heure et les zones de texte.

Structure : `.fn-field` contient un `<label class="fn-label" for="…">` puis un `<input class="fn-input">` ou un `<textarea class="fn-input">`. Une valeur non modifiable (fuseau horaire) utilise `fn-input--readonly`. En cas d'erreur : `aria-invalid="true"` et un texte d'aide `.fn-hint` qui explique quoi corriger. Le libellé est obligatoire : le contour `border-strong` seul ne suffit pas à repérer le champ.
