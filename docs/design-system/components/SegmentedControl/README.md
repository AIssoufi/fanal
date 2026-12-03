# SegmentedControl

Choix exclusif entre deux à quatre options courtes, affichées côte à côte sur un rail.

Chaque option est un `<button>` avec `aria-pressed` ; une seule est à `true`. Usage : mode de publication (Publier maintenant, Programmer, Brouillon), vue du calendrier (Semaine, Mois). Les filtres réseau (`fn-filter`) et les onglets d'aperçu (`fn-tab`) suivent le même principe en forme de pilule, mais acceptent plusieurs filtres actifs.
