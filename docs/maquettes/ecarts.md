# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 6 décembre 2026 | Boutons texte sur téléphone (MobileReviewUndo, MobileHome, MobileCalendar, MobileLegal, fenêtre « La démo a été remise à zéro » de MobileDemo) | 44 px | 48 px (`control-xl`), comme partout sur téléphone | T27a. La règle « Tailles selon l’écran » met tous les boutons à `control-xl` sous 768 px ; ces maquettes n’ont pas été redessinées. |
| 6 décembre 2026 | Boutons icône sur téléphone (`IconButton`) | 44 px (MobileCalendar, MobileCompose) | 44 px (`control-lg`), comme dessiné | T27a. La règle « Tailles selon l’écran » parle de « Bouton » sans dire si les boutons icône en font partie. |
| 6 décembre 2026 | Calendrier, évènement d’une publication à valider (Calendar, CalendarWeek, TabletCalendar, MobileCalendar) | Aucun évènement « À valider » dessiné | Libellé « À valider », fond `warning-tint`, texte `on-warning-tint`, comme StatusPill | T27a. Le backlog demande l’état « À valider » dans le calendrier ; les couleurs viennent de la règle « États d’une publication ». |
| 6 décembre 2026 | Calendrier, compteurs du mois (Calendar) | « Programmées », « Brouillons », « Publiées » | Une publication à valider ne compte dans aucun compteur | T27a. Elle n’est pas encore programmée, et la maquette n’a pas de compteur « À valider ». Avant, elle comptait dans « Programmées ». |
| 6 décembre 2026 | Fil X, message trop long (Thread) | Contour `#E3A58C` (`danger-border`) | Contour `danger-strong` | T27a. La règle « Danger » réserve `danger-strong` aux contours de champ en erreur, et `danger-border` aux boutons et encadrés. |
| 6 décembre 2026 | Réglages d’un compte, encadré « Déconnecter ce compte » (AccountSettings) | Fond blanc, contour `danger-border` | Fond `danger-tint`, contour `danger-border` | T27a. Décision 1.5 du 6 décembre : « Fond de l’encadré de déconnexion : `danger-tint` ». |
| 6 décembre 2026 | Fenêtre « Session expirée » (SessionExpired) | « Changer de compte » à gauche, « Se reconnecter » à droite (`space-between`) | Comme la maquette | T27a, à trancher. La règle « Fenêtres de dialogue » groupe les boutons du pied à droite ; la fenêtre de remise à zéro de la démo la suit désormais. |
