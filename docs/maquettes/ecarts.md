# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 7 décembre 2026 | Bloc de code des pages de composant (SbButtonDocs) | Code en monospace de 13 px, `line-height: 1.6`, soit 20,8 px | Style `label` en graisse normale : 13 px sur 18 px, comme le code de l’Accueil | T29d. Aucun jeton ne vaut 1,6 ; jeton le plus proche, celui du code de l’Accueil, dont le retour à la ligne sert de modèle. |
| 7 décembre 2026 | Bloc de code, première ligne longue (SbButtonDocs) | « Copier » posé en haut à droite par-dessus le code, marge droite du code de 40 px : une première ligne plus longue que la place passerait sous le bouton | « Copier » flotte à droite : les lignes à sa hauteur passent à la ligne avant lui, les suivantes gardent la marge de 40 px (`space[10]`) | T29d. Le code ne passe jamais sous le bouton ; sans ligne longue, le rendu est celui de la maquette. |
| 7 décembre 2026 | « Copier », survol (SbButtonDocs) | Aucun survol dessiné | Texte et icône en `on-nav` au survol, au lieu de `on-nav-muted` | T29d. Un retour au survol, comme « Afficher le code », qui passe à `accent-strong`. |
| 7 décembre 2026 | « Copier », focus clavier (SbButtonDocs) | Aucun focus dessiné ; règle : anneau de 2 px en `accent` décalé de 2 px | Anneau de 2 px tracé à l’intérieur du bouton, dans l’`accent` du thème sombre (`#4FBFAE`, 8:1 sur `nav`) | T29d. À trancher : l’`accent` clair n’a que 2,8:1 sur `nav`, sous le 3:1 d’un indicateur de focus ; décalé vers l’extérieur, l’anneau serait coupé par le bord arrondi du cadre, que le bouton touche à droite. |
| 7 décembre 2026 | « Copié » et copie refusée (SbButtonDocs) | État « Copié » décrit, non dessiné ; aucun échec prévu | « Copié » garde l’icône de copie ; si le navigateur refuse la copie (page non sécurisée, permission refusée), le bouton reste « Copier », sans message ni annonce | T29d. Aucun texte d’échec n’existe ; le bouton n’annonce jamais une copie qui n’a pas eu lieu. |

Dernier tri : 7 décembre 2026, 12 lignes de la reprise du T29b et du T29c, décisions dans `decisions-6-decembre.md` (partie 12).
