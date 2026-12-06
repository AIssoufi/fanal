# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 7 décembre 2026 | Button, variante Danger (AccountSettings ; DeleteDraft, TeamRoles, MobileTeamRoles, SbButtonDocs) | « Oui, déconnecter » d’AccountSettings : 16 px de marge de chaque côté ; « Supprimer » et « Devenir rédacteur » : 20 px | 20 px (`space[5]`) pour tout bouton Danger, « Oui, déconnecter » compris | T30. Une seule marge par variante ; 20 px est celle de la fiche Button (SbButtonDocs) et de trois maquettes sur quatre. |
| 7 décembre 2026 | Carte d’un compte à reconnecter (Accounts), réponse d’un réseau en échec (PublishFailed) | Le T30 les range parmi les « Danger contour » ; les maquettes n’y dessinent aucun bouton de danger : `danger-border` y entoure la carte du compte et l’encadré de la réponse, et « Reconnecter » est un bouton principal | Inchangés : contour `danger-border` de la carte et de l’encadré, « Reconnecter » principal | T30. Ce ne sont pas des boutons, et le T30 laisse tels quels les encadrés de danger. À trancher si un bouton de ces écrans devait passer en Danger contour. |
| 7 décembre 2026 | Fenêtre « Quitter sans enregistrer ? » (SystemFeedback) | « Quitter » en Danger contour, à gauche de « Enregistrer le brouillon » | Aucune fenêtre : l’app ne la code pas (le texte non enregistré de Publier survit à un changement d’écran de l’onglet) | T30. Rien à remplacer. À trancher : un ticket pour coder cette fenêtre, ou la maquette à retirer. |

Dernier tri : 6 décembre 2026, 7 lignes du T29a, décisions dans `decisions-6-decembre.md` (partie 9).
