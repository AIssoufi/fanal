# Compléments du 5 décembre 2026 : ce qu'il faut coder

Les maquettes demandées le 5 décembre sont livrées. Elles sont sur la page « Compléments du 5 décembre » du canevas et dans `docs/maquettes/`. Ce document dit, ticket par ticket, ce qu'elles changent dans le code. Les tickets correspondants sont dans `docs/backlog.md`, avec le statut « à faire ».

Les règles de `CLAUDE.md` s'appliquent comme d'habitude : un ticket par session, plan d'abord, tests au vert, commit, backlog à jour.

## Ordre conseillé

| Ordre | Ticket | Sujet | Taille |
| --- | --- | --- | --- |
| 1 | T21c | Bouton « Essayer la démo » | petite |
| 2 | T21d | Signalement de la démo : bandeau, profil, menu, fin de session | moyenne |
| 3 | T15e | Changement de rôle d'un membre | moyenne |
| 4 | T16e | Bouton « Annuler ma décision » (la route de l'API existe) | petite |
| 5 | T15g | Page d'invitation alignée sur sa maquette | moyenne |
| 6 | T23d | Mentions légales, confidentialité et leurs liens | moyenne |
| 7 | T23h | Textes validés de la partie B | petite, mais touche beaucoup de fichiers |
| 8 | T23g | Gabarit des e-mails, HTML et texte brut | grande, à découper en deux sessions |

## Comment lire les nouvelles maquettes

Les nouvelles planches sont des **planches d'états** : en haut, l'écran dans son état principal, en taille réelle ; dessous, chaque état (chargement, erreur, vide, succès, refus de l'API) dans un cadre titré, avec une note grise qui dit quand il apparaît et quelle réponse de l'API le déclenche. Les versions mobiles montrent un écran de 390 × 844 par état.

Les notes grises et les en-têtes de planche sont des annotations : ils ne vont pas dans l'application.

Les couleurs sont écrites en hexadécimal ; la table de correspondance avec les jetons est dans `docs/maquettes/README.md`. La pastille « À valider » suit le code actuel (`signal` et `onSignal`).

| Maquette | Ticket |
| --- | --- |
| DemoAccess, MobileDemo (trois premiers écrans), Login, MobileLogin | T21c |
| DemoAccess (bandeau, fin de session), DemoProfile, MobileDemo | T21d |
| TeamRoles, MobileTeamRoles | T15e |
| ReviewUndo, MobileReviewUndo | T16e |
| Invitation, MobileInvitation | T15g |
| LegalNotice, Privacy, MobileLegal ; liens dans Login, MobileLogin, Signup, Invitation, Profile, MobileMenu | T23d |
| ScreenTexts et `docs/maquettes/textes.md` | T23h |
| EmailTemplate, Emails | T23g |

## Décisions déjà prises

- Démo : session partagée « Visiteur Démo » (`demo@maisonlumen.fr`), rédacteur sans validation, ouverte sans mot de passe par `POST /auth/demo` ; adresse et mot de passe verrouillés ; nom et fuseau modifiables jusqu'à la remise à zéro (T21b).
- Un admin change le rôle d'un membre avec une liste déroulante qui remplace la pastille.
- « Annuler ma décision » existe : `POST /posts/{post_id}/cancel-decision` (T16e, `docs/posts.md`). La décision annulée disparaît de l'historique et son e-mail quitte la file s'il n'est pas parti ; la maquette ReviewUndo suit ces choix.
- Éditeur des pages légales : « Adam Issoufi, projet personnel » ; contact fanal@issoufi.fr.
- Libellés des rôles : « Administrateur », « Rédacteur », « Lecteur », partout.

## T21c Bouton « Essayer la démo »

Maquettes : Login, MobileLogin, DemoAccess (section « Connexion »), MobileDemo (trois premiers écrans).

- [ ] Encadré « Découvrir sans compte » entre le bouton « Se connecter » et « Pas encore de compte ? » : titre, phrase, bouton secondaire pleine largeur « Essayer la démo ». Textes exacts de la maquette.
- [ ] Le bouton appelle `POST /auth/demo`, ouvre la session comme une connexion sans « Rester connecté », oublie les données et le brouillon d'un autre compte dans l'onglet, puis ouvre le tableau de bord.
- [ ] Pendant l'appel : bouton désactivé, indicateur, libellé « Ouverture de la démo… », `aria-busy`. Le formulaire de connexion reste utilisable.
- [ ] Erreurs sous le bouton, dans l'encadré : 503 `demo-unavailable` → « La démo n’est pas prête pour le moment. Réessayez dans quelques minutes. » ; 429 → « Trop de démos ouvertes depuis cette connexion. Réessayez dans une heure. » ; réseau ou autre 5xx → « La démo ne répond pas pour le moment. Réessayez dans un instant. ». Le bouton redevient actif.
- [ ] Les liens légaux du bas de la page viennent au T23d.
- [ ] Mocks : `POST /auth/demo` dans `mocks/auth/`, avec une session de Visiteur Démo.
- [ ] Tests : composant (les quatre états), parcours e2e « Essayer la démo » puis tableau de bord sur la vraie API, axe sans violation.

## T21d Signalement de la démo

Maquettes : DemoAccess (bandeau, fin de session), DemoProfile, MobileDemo (menu, profil, fin de session).

- [ ] La session dit qu'elle est de démo. Si rien ne le dit encore, ajouter `is_demo` à la réponse de `GET /me` (et au contenu de session lu par le front), documenté dans `docs/authentication.md`. Ne pas comparer l'adresse côté front.
- [ ] Bandeau permanent en haut de la zone de contenu, sur toutes les pages connectées, au dessus du titre, sans recouvrir la barre latérale : « Démo partagée : les autres visiteurs voient vos changements, et tout revient à zéro chaque nuit. » avec le lien « Créer mon compte » (déconnexion de la démo puis `/inscription`). Fond `accentTint`, texte `accentStrong`, hauteur minimale 44 px. Pas de bouton de fermeture. `role="note"`, pas d'annonce répétée.
- [ ] Mobile : bandeau d'une ligne au dessus de chaque écran, « Démo partagée, remise à zéro chaque nuit », sans lien.
- [ ] Menu mobile en démo : carte Visiteur Démo, encadré « Démo partagée » (texte de MobileDemo), « Créer mon compte », « Quitter la démo » (déconnexion), liens légaux.
- [ ] Profil en démo (`/profil`) : pas de photo ; nom modifiable ; adresse en lecture seule avec l'aide « Compte de démonstration partagé : l’adresse ne se change pas. » ; carte « Votre accès à la démo » ; carte « Mot de passe » sans formulaire ; carte « Session » avec « Quitter la démo » ; notifications remplacées par « Aucun e-mail ne part depuis la démo : les adresses de Maison Lumen sont fictives. ». Textes exacts de DemoProfile. L'heure « depuis 14 h 32 » vient de l'ouverture de la session ; si le front ne la connaît pas, retirer ce morceau de phrase et le signaler.
- [ ] Fin de session : quand le renouvellement échoue pour une session de démo, afficher la fenêtre « La démo a été remise à zéro » (boutons « Rouvrir la démo », qui rappelle `POST /auth/demo`, et « Aller à la connexion ») à la place de « Session expirée ». En panneau depuis le bas sur mobile. Focus sur le titre.
- [ ] Tests : bandeau présent en démo et absent sinon ; profil verrouillé ; fenêtre de fin de session ; axe.

## T15e Changement de rôle

Maquettes : TeamRoles, MobileTeamRoles. API prête : `PATCH /members/{user_id}` (T15a).

- [ ] Pour un admin, la pastille du rôle d'un autre membre devient une liste déroulante native stylée comme un champ (Administrateur, Rédacteur, Lecteur), libellé accessible « Rôle de <nom> ». Sur mobile, libellé visible et liste pleine largeur.
- [ ] Changement envoyé tout de suite, sans confirmation. Pendant la requête, la liste est désactivée avec un indicateur. Succès : toast « <Nom> est maintenant <rôle>. Un e-mail l’en informe. » Échec réseau ou 5xx : la liste reprend l'ancienne valeur, toast « Le rôle de <Nom> n’a pas pu être changé. » avec « Réessayer ».
- [ ] Passer un membre à Rédacteur fait apparaître sa case « Validation requise avant publication » (valeur renvoyée par l'API) ; à Lecteur, la case laisse place à « Lit les publications, sans en créer » ; à Administrateur, « Publie sans validation ».
- [ ] Sa propre ligne : si l'admin est le seul admin, pastille fixe et aide « Seul administrateur de l’espace. Nommez-en un autre avant de changer votre rôle. ». S'il y a un autre admin, liste déroulante ; choisir un autre rôle ouvre la confirmation « Ne plus être administrateur ? » (boutons « Annuler » et « Devenir rédacteur » ou « Devenir lecteur ») ; après confirmation, la session est renouvelée et la page suit le nouveau rôle.
- [ ] 409 `last-admin` : la liste reprend « Administrateur » et l'encadré d'erreur s'affiche sous la ligne : « L’espace doit garder au moins un administrateur. Nommez-en un autre avant de changer ce rôle. »
- [ ] Rédacteurs et lecteurs : pastilles en lecture seule, comme aujourd'hui.
- [ ] État vide (admin seul) : encadré « Vous êtes seul dans l’équipe » avec « Inviter un membre ».
- [ ] Mocks et tests : composant (chaque état), mocks de `PATCH /members`, parcours e2e d'un admin qui passe un lecteur en rédacteur, axe.

## T16e Bouton « Annuler ma décision »

Maquettes : ReviewUndo, MobileReviewUndo. API prête : `POST /posts/{post_id}/cancel-decision`.

- [ ] Après une décision sur l'écran Review, le panneau montre « Annuler ma décision » (bouton discret avec l'icône d'annulation), seulement pour l'admin qui a pris la décision. Le front doit le savoir sans deviner : si l'historique ou la publication ne le dit pas, exposer `can_cancel_decision` (calculé par `can_cancel_decision` du domaine) dans la réponse lue par l'écran, et le documenter.
- [ ] Pendant l'appel : « Annulation… », bouton désactivé.
- [ ] Succès : statut « À valider », panneau « Votre décision » vide, toast « Décision annulée : la publication est de nouveau à valider. », focus sur le titre « Votre décision ». La liste `/validation` et le badge de navigation sont relus ; la publication revient dans « À valider » avec l'étiquette « De retour » jusqu'à la prochaine décision (si cette étiquette demande une donnée que l'API n'a pas, ne pas la faire et le signaler).
- [ ] 409 `decision-not-cancellable` : encadré « Trop tard pour annuler » avec la phrase de la maquette. Publication partie : « La publication est partie le <date> à <heure>. Votre décision ne peut plus être annulée. » et « Voir la publication ». Publication reprise par l'auteur : « Hugo Martin a déjà repris la publication. Votre décision ne peut plus être annulée. ». Si la réponse ne permet pas de distinguer les deux cas, afficher la seconde phrase sans nom : « La publication a changé depuis votre décision. Votre décision ne peut plus être annulée. » et le signaler.
- [ ] Erreur réseau : toast « Impossible d’annuler la décision. Réessayez dans un instant. » avec « Réessayer ».
- [ ] Tests : composant, mocks de `cancel-decision`, ajout au parcours `e2e/review.spec.ts` (valider puis annuler), axe.

## T15g Page d'invitation alignée

Maquettes : Invitation, MobileInvitation. Page existante : `features/auth/InvitationPage/`.

- [ ] Encadré de résumé sous le titre : carré « ML » de l'espace, nom de l'espace, « Invitation de <nom> », rôle et sa phrase. La phrase dépend du rôle et de la validation : ajouter `requires_review` et `expires_at` à la réponse de `GET /invitations/{token}` (et à `docs/team.md`).
- [ ] Adresse en lecture seule sous l'intitulé « Adresse e-mail », avec l'aide « L’invitation est liée à cette adresse. »
- [ ] Adresse avec compte : encadré « Vous avez déjà un compte Fanal avec cette adresse. Saisissez son mot de passe pour rejoindre l’espace. », bouton « Se connecter et rejoindre ».
- [ ] Phrase de bas de carte : « Ce lien reste valable jusqu’au <jour date>. Ce n’est pas vous ? Ignorez simplement cette invitation. » (date tirée de `expires_at`, dans le fuseau du navigateur).
- [ ] Erreurs, aux places de la maquette : mot de passe (« Mot de passe incorrect. Vérifiez-le ou choisissez « Mot de passe oublié ? ». »), déjà membre (encadré avec « Aller à la connexion »), autre espace (titre et phrase « Fanal ne permet qu’un espace par compte. Demandez à <nom> d’inviter une autre adresse. »), trop de tentatives (« Trop de tentatives. Réessayez dans 5 minutes. », durée tirée de `Retry-After`).
- [ ] Erreur de chargement (réseau ou 5xx à l'ouverture) : carte « Impossible d’ouvrir l’invitation » avec « Réessayer », à la place de la page Erreur serveur.
- [ ] Chargement : squelette de la carte.
- [ ] Succès : toast « Bienvenue, <prénom> » / « Vous avez rejoint Maison Lumen avec le rôle rédacteur. » sur le tableau de bord. Prénom : le premier mot du nom saisi ou du compte.
- [ ] Liens légaux en bas de la page ; la case des conditions mène à `/mentions-legales#conditions` et `/confidentialite`.
- [ ] Mobile : champs de 48 px, texte de 16 px.
- [ ] Tests : mises à jour des tests de la page, des mocks et de `e2e/auth.spec.ts`, axe.

## T23d Pages légales

Maquettes : LegalNotice, Privacy, MobileLegal.

- [ ] Routes publiques `/mentions-legales` et `/confidentialite`, sans session, dans une mise en page publique : barre haute avec le logo (vers la connexion) et « Se connecter », sommaire collant à gauche sur bureau, article de 720 px, pied avec le lien vers l'autre page. Une colonne sans sommaire sous 768 px ; les tableaux passent en deux lignes sous 480 px.
- [ ] Textes exacts des maquettes, titres à ancres (`#editeur`, `#conditions`, etc.). Tous les `[À COMPLÉTER PAR ADAM]` et `[… À COMPLÉTER PAR ADAM]` sont regroupés dans un seul fichier de constantes, affichés tels quels, et listés dans la PR.
- [ ] Liens : bas de la connexion, de l'inscription et de l'invitation ; bas de Mon profil ; bas du menu mobile, au dessus de la version. La case de l'inscription mène aux deux pages.
- [ ] Titres d'onglet : « Fanal, mentions légales » et « Fanal, confidentialité ».
- [ ] Ajouter les deux routes au sitemap et à `docs/navigation.md` s'ils existent ; vérifier que `robots.txt` ne les exclut pas.
- [ ] Tests : rendu des deux pages, liens présents sur les cinq écrans, axe.

## T23h Textes validés

Maquette : ScreenTexts. Liste complète : `docs/maquettes/textes.md`.

- [ ] Reporter chaque ligne « remplacé » de `textes.md` dans les constantes de texte concernées (chercher le texte actuel avec `grep -rn` dans `apps/web/src` et `apps/api/src`). Une ligne « gardé » ne demande rien.
- [ ] Les formes plurielles et variantes de la colonne « Remarque » (« Échec sur 1 réseau », « 5 tentatives, la dernière à 10 h 15 », nom du réseau, durée de `Retry-After`, etc.) sont codées et testées.
- [ ] Les tests qui citent un ancien texte sont mis à jour, pas supprimés.
- [ ] Description de la page (`index.html`, meta description et og:description) : texte retenu.
- [ ] Les textes signalés « à valider par Adam » dans les tickets passés et listés dans `textes.md` peuvent perdre cette mention dans le backlog.

## T23g Gabarit des e-mails

Maquettes : EmailTemplate (gabarit, règles, mobile), Emails (les sept e-mails et leurs variantes). Code : `apps/api/src/fanal/application/emails/messages.py`.

Session 1, contenu :
- [ ] `EmailMessage` gagne une version HTML à côté du texte brut ; chaque e-mail est décrit par des blocs (salutation, titre, paragraphes, bloc cité facultatif, phrase après, bouton et lien, note, raison de l'envoi) au lieu d'un texte libre.
- [ ] Textes exacts de la planche Emails, pour les sept e-mails et leurs variantes (validé avec ou sans commentaire, échec sur un ou plusieurs réseaux, rôle administrateur, rédacteur ou lecteur, invitation avec ou sans validation, ce qui demande `requires_review` dans la charge de l'invitation).
- [ ] Salutation : nom complet tel qu'aujourd'hui (« Bonjour Hugo Martin, ») tant qu'Adam n'a pas décidé d'un champ prénom ; les maquettes montrent le prénom.
- [ ] Le texte brut suit la planche : bouton écrit « Libellé : » puis le lien ; pied séparé par « -- ».
- [ ] Tests : un test par e-mail et par variante, sur les deux versions.

Session 2, mise en forme :
- [ ] HTML en tableaux et styles en ligne, 600 px, compatible avec les messageries courantes ; logo en PNG 56 × 56 hébergé avec le front, texte alternatif « Fanal » ; polices de repli Arial ou Helvetica ; couleurs des jetons.
- [ ] Sous 480 px : marges réduites, bouton pleine largeur, titre à 21 px.
- [ ] L'adaptateur d'envoi transmet les deux versions (multipart) ; en local, le journal garde le texte brut.
- [ ] Rien ne part vers `@maisonlumen.fr` (règle de `docs/demo.md`), inchangé.
- [ ] Un aperçu HTML des sept e-mails est généré en local (commande ou test qui écrit des fichiers ignorés par git) pour les relire dans un navigateur.

## Points encore ouverts

L'agent applique le choix par défaut et le signale dans la PR ; Adam tranche plus tard.

| Sujet | Choix par défaut |
| --- | --- |
| Prénom dans les e-mails et le toast de bienvenue | Nom complet dans les e-mails ; premier mot du nom dans le toast |
| Nom de Visiteur Démo modifiable par tous les visiteurs | Gardé modifiable (décision T21b) |
| Textes `[À COMPLÉTER PAR ADAM]` des pages légales | Affichés tels quels, regroupés dans un fichier |
| Composants absents de `@fanal/ui` (liste déroulante, case à cocher, squelette) | Utiliser ceux du kit s'ils existent ; sinon les ajouter au kit avec une story, sans valeur en dur |
| Étiquette « De retour » dans « À valider » | Faite seulement si l'API sait qu'une décision a été annulée ; sinon signalée |

## Message de lancement

Une session par ticket, `/clear` entre deux tickets :

```
Lis CLAUDE.md, docs/backlog.md et docs/maquettes/complements-5-decembre.md. Prends le ticket <T21c> : lis sa section dans complements-5-decembre.md et les maquettes qu'elle cite (planches d'états : chaque cadre titré est un état à coder, les notes grises disent quand il apparaît). Propose ton plan et attends mon accord.
```
