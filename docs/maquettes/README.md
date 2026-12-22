# Maquettes Fanal

Ces fichiers sont la référence visuelle et textuelle de l'application. Ils ne se modifient pas : ils se lisent.

## Format des fichiers .dc.html

Chaque écran est un fichier `.dc.html` produit par un outil de maquettage. Il contient :

- un balisage HTML dans `<x-dc>` avec des styles en ligne : c'est la mise en page à reproduire (marges, tailles, rayons, couleurs) ;
- des trous `{{nom}}` remplis par la fonction `renderVals()` du script en bas de fichier : c'est là que se trouvent les données d'exemple et la logique d'état (onglet actif, mode, valeurs calculées) ;
- `<sc-for each="...">` pour les listes et `<sc-if value="...">` pour l'affichage conditionnel ;
- `<dc-import src="Sidebar.dc.html">` pour les composants partagés (Sidebar, TabletRail, MobileTabBar) ;
- des liens `href="X.dc.html"` qui indiquent vers quel écran mène chaque bouton. Ils décrivent la navigation de l'application.

Le bloc `<script type="application/json" data-dc-props>` éventuel liste les réglages de la maquette (couleur d'accent alternative, etc.). Seule la valeur par défaut compte.

`canvas.json` donne la taille de chaque planche (largeur 1440 pour l'ordinateur, 834 pour la tablette, 390 pour le mobile, 720 pour les fenêtres de dialogue présentées seules) et leur regroupement par page.

Pour voir un écran, ouvrir le fichier dans un navigateur ne suffit pas toujours (les trous restent visibles). Lire le balisage et `renderVals()` ensemble.

## Couleurs en dur et jetons

Les maquettes écrivent les couleurs en hexadécimal. Dans le code, chaque valeur devient un jeton de `../design-system/tokens.json` :

| Hex | Jeton |
| --- | --- |
| #F4F5F3 | ground |
| #FFFFFF | surface (ou on-accent sur fond accent) |
| #FAFAF8 | surface-muted |
| #EEEFEC | surface-sunken |
| #E3E5E1 | border |
| #D5D8D3 | border-strong |
| #15181C | ink (ou nav pour la barre latérale) |
| #3E444A | ink-soft |
| #5B6168 | ink-muted |
| #0F6B60 | accent |
| #0B4F47 | accent-strong, on-accent-tint |
| #E8F2EF | accent-tint |
| #F0B13B | signal |
| #21252A, #2A2F35 | nav-raised, nav-active |
| #C9CED3 | on-nav-muted |
| #8A2B0C, #B4441C, #FCEBE4 | danger, danger-strong, danger-tint |
| #C98A12 | warning |
| #B9BEB7 | draft-border |
| #1F55C9, #0A5AA8, #C0261D, #2A2D31, #000000 | net-facebook, net-linkedin, net-youtube, net-tiktok, net-x |

Valeurs proches sans jeton dédié (à rattacher au plus proche, sans créer de nouveau jeton) :

| Hex | Usage dans les maquettes | Jeton à utiliser |
| --- | --- | --- |
| #4A5057 | texte d'onglet inactif | ink-soft |
| #E6EEEC | fond d'avatar à initiales | accent-tint |
| #E4E6E2 | hachures des zones vides | border |
| #C4C8C2 | pointillés des zones de dépôt | border-strong |
| #3A3F45 | fond gris derrière les fenêtres de dialogue présentées seules | à ne pas reproduire : c'est le fond de la planche ; dans l'app, la fenêtre s'ouvre sur l'écran courant avec un voile |
| #2F4FD8 | couleur d'accent alternative proposée en réglage | ignorer |

Polices : Space Grotesk (titres, jeton display) et Inter (texte, jeton sans).

## Index des écrans

| Fichier | Écran | Route ou déclencheur | Ticket |
| --- | --- | --- | --- |
| Sidebar.dc.html | Barre latérale (composant) | toutes les pages connectées | T04 |
| TabletRail.dc.html | Rail de navigation tablette (composant) | toutes les pages connectées, 768 à 1199 px | T04, T22 |
| MobileTabBar.dc.html | Barre d'onglets mobile (composant) | toutes les pages connectées, moins de 768 px | T04, T22 |
| MobileMenu.dc.html | Menu « Plus » mobile | /menu (onglet Menu) | T04a, T22 |
| NotFound.dc.html | Page introuvable | route inconnue | T04 |
| ServerError.dc.html | Erreur serveur | erreur 5xx ou exception non gérée | T04 |
| SystemFeedback.dc.html | Messages courts, bannières, champs en erreur | transverse | T04 |
| Login.dc.html | Connexion | /connexion | T07 |
| MobileLogin.dc.html | Connexion mobile | /connexion | T07, T22 |
| Signup.dc.html | Créer un compte | /inscription | T07 |
| SignupGoogle.dc.html | Finir son inscription avec Google | /inscription/google | #135 |
| SessionExpired.dc.html | Session expirée | renouvellement refusé | T07 |
| ForgotPassword.dc.html | Mot de passe oublié | /mot-de-passe-oublie | T08 |
| Profile.dc.html | Mon profil | /profil | T08 |
| Drafts.dc.html | Brouillons | /brouillons | T09 |
| DeleteDraft.dc.html | Supprimer un brouillon | bouton supprimer | T09 |
| Main.dc.html | Nouvelle publication | /publier, /publier/:id | T10 |
| FullPreview.dc.html | Aperçu en grand | bouton aperçu | T10 |
| TabletCompose.dc.html | Nouvelle publication tablette | /publier | T10, T22 |
| MobileCompose.dc.html | Nouvelle publication mobile | /publier | T10, T22 |
| Thread.dc.html | Créer un fil | bouton fil dans l'éditeur | T11 |
| MediaPicker.dc.html | Ajouter un média | bouton média dans l'éditeur | T12 |
| Scheduled.dc.html | Publication programmée | après « Programmer » | T13 |
| Published.dc.html | Publication envoyée | après « Publier maintenant » | T13 |
| PublishFailed.dc.html | Échec de publication | cible en échec | T13 |
| Calendar.dc.html | Calendrier, vue mois | /calendrier | T14 |
| CalendarWeek.dc.html | Calendrier, vue semaine | /calendrier?vue=semaine | T14 |
| TabletCalendar.dc.html | Calendrier tablette | /calendrier | T14, T22 |
| MobileCalendar.dc.html | Calendrier mobile | /calendrier | T14, T22 |
| InviteMember.dc.html | Inviter un membre | bouton inviter | T15 |
| AccessDenied.dc.html | Accès refusé | erreur 403 | T15 |
| Review.dc.html | Publications à valider | /validation | T16 |
| Accounts.dc.html | Comptes et équipe | /comptes | T15, T17 |
| ConnectAccount.dc.html | Connecter un compte | bouton connecter | T17 |
| Reconnect.dc.html | Reconnecter un compte | compte expiré | T17 |
| AccountSettings.dc.html | Paramètres d'un compte | /comptes/:id | T17 |
| Stats.dc.html | Statistiques | /statistiques | T19 |
| MobileStats.dc.html | Statistiques mobile | /statistiques | T19, T22 |
| Dashboard.dc.html | Tableau de bord | / | T20 |
| DashboardLoading.dc.html | Tableau de bord en chargement | / pendant le chargement | T20 |
| TabletHome.dc.html | Tableau de bord tablette | / | T20, T22 |
| MobileHome.dc.html | Tableau de bord mobile | / | T20, T22 |
| Invitation.dc.html | Accepter une invitation, états compris | /invitation?jeton=… | T15 |
| MobileInvitation.dc.html | Accepter une invitation, mobile | /invitation?jeton=… | T15, T22 |
| DemoAccess.dc.html | Bouton « Essayer la démo », bandeau de démo, fin de session à la remise à zéro | /connexion ; toutes les pages connectées en démo | T21 |
| DemoProfile.dc.html | Profil de Visiteur Démo, avec le bandeau | /profil en démo | T21 |
| MobileDemo.dc.html | Démo, mobile : connexion, bandeau, menu, profil, fin de session | /connexion, /menu, /profil en démo | T21, T22 |
| TeamRoles.dc.html | Changer le rôle d’un membre, états compris | /comptes, section Équipe | T15 |
| MobileTeamRoles.dc.html | Changer le rôle d’un membre, mobile | /comptes depuis le menu | T15, T22 |
| ReviewUndo.dc.html | Après « Annuler ma décision », états compris | /validation, bouton « Annuler ma décision » | T16 |
| MobileReviewUndo.dc.html | Annuler une décision, mobile | /validation | T16, T22 |
| LegalNotice.dc.html | Mentions légales (avec les conditions d’utilisation) | /mentions-legales | T23 |
| Privacy.dc.html | Politique de confidentialité | /confidentialite | T23 |
| MobileLegal.dc.html | Pages légales, mobile | /mentions-legales, /confidentialite | T23 |
| EmailTemplate.dc.html | Modèle d’e-mail, HTML et texte brut | e-mails envoyés par la file send_email | T05 |
| Emails.dc.html | Les sept e-mails dans le modèle | e-mails envoyés par la file send_email | T08, T13, T15, T16 |
| ScreenTexts.dc.html | Textes des écrans validés ou remplacés | transverse | voir textes.md |
| SbWelcome.dc.html | Storybook : interface habillée et page d’accueil | storybook.issoufi.fr | T29 |
| SbColors.dc.html | Storybook : Fondations, Couleurs | storybook.issoufi.fr | T29 |
| SbTypography.dc.html | Storybook : Fondations, Typographie | storybook.issoufi.fr | T29 |
| SbButtonDocs.dc.html | Storybook : modèle de page d’un composant | storybook.issoufi.fr | T29 |
| SbStory.dc.html | Storybook : story seule et panneau Contrôles | storybook.issoufi.fr | T29 |
| SbBrand.dc.html | Storybook : icône, logo, image d’aperçu, thème de l’interface | storybook.issoufi.fr | T29 |

Les routes sont des propositions : elles peuvent évoluer au ticket T04 tant que la table est mise à jour ici dans un commit séparé, avec l'accord d'Adam.

## Compléments du 5 décembre 2026

Les écrans ajoutés le 5 décembre sont sur la page « Compléments du 5 décembre » du canevas. Ils changent aussi des maquettes existantes :

- Login et MobileLogin : encadré « Découvrir sans compte » avec « Essayer la démo », liens vers les pages légales en bas ;
- Signup : liens des conditions d’utilisation et de la politique de confidentialité, liens légaux en bas ;
- Profile et MobileMenu : liens vers les pages légales ;
- Sidebar : propriétés `user` et `profile-href`, Camille Roux et Profile.dc.html par défaut.

Les textes écrits pendant le développement, validés ou remplacés, sont listés dans [textes.md](textes.md).

Ce qu’il faut coder pour ces écrans, ticket par ticket, est dans [complements-5-decembre.md](complements-5-decembre.md).

## Décisions du 6 décembre 2026 et contrôle des valeurs

Les écarts remontés pendant le développement jusqu’au 9 décembre 2026 sont tranchés dans [decisions-6-decembre.md](decisions-6-decembre.md), qui reste valable : ces décisions priment sur les maquettes plus anciennes. Depuis, chaque écart est une issue GitHub labellisée `deviation`, que le designer tranche sur GitHub (guide : [../deviations/README.md](../deviations/README.md)). Toutes les maquettes sont ramenées sur les jetons de `../design-system/tokens.json`, et les règles de conception sont en fin de `../design-system/README.md`.

Avant de livrer ou de modifier une maquette : `python3 docs/maquettes/check_tokens.py`. Il refuse toute couleur, taille de texte, marge ou rayon absent des jetons.

La table « Couleurs en dur et jetons » plus haut garde les anciennes valeurs pour mémoire : les maquettes n’en contiennent plus aucune hors jetons.

## Paquet du 22 décembre 2026 : déplacer une publication

Le dossier [2026-12-22-calendar-drag-and-drop/](2026-12-22-calendar-drag-and-drop/README.md) est le paquet de design livré par l’issue #205, copié sans ses tickets, qui sont les issues #208 à #212 : déplacer une publication du calendrier en la faisant glisser, ou avec l’action « Déplacer ». Il s’ajoute aux maquettes du calendrier et n’en remplace aucune. Son `README.md` décrit le comportement : gestes, cibles, états, mouvement et accessibilité.

Ses planches sont du HTML et du CSS simples, sans trous ni script : elles s’ouvrent telles quelles dans un navigateur. Chacune a sa capture du même nom dans `captures/`.

| Planches (`mockups/`) | Ce qu’elles montrent | Complètent |
| --- | --- | --- |
| month-drag.html, month-saved.html | Mois, ordinateur : publication tenue, puis déplacée | Calendar.dc.html |
| week-drag.html | Semaine : publication tenue au dessus d’un créneau, « Déplacer » dans le détail | CalendarWeek.dc.html |
| tablet-drag.html | Mois, tablette : appui long, puis dépôt sur un jour | TabletCalendar.dc.html |
| phone-rest.html, phone-drag.html, phone-move-panel.html | Téléphone : au repos, carte tenue, panneau « Déplacer la publication » | MobileCalendar.dc.html |
| move-dialog.html, move-dialog-daily.html, move-dialog-past-time.html, move-dialog-failed.html | Fenêtre « Déplacer la publication » : simple, quotidienne, heure passée, échec | toutes les vues |
| event-states.html, messages.html | Tous les états du déplacement, tous les messages | toutes les vues |

Ses textes sont repris dans [textes.md](textes.md) et ses jetons `motion` dans `../design-system/tokens.json`.
