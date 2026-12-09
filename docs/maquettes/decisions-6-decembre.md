# Décisions du 6 décembre 2026 sur les écarts remontés par l'agent

> Archive : ces décisions restent valables, mais depuis le 9 décembre 2026, chaque nouvel écart est une issue GitHub labellisée `deviation`, que le designer tranche sur GitHub ([guide du designer](../deviations/README.md)). Ce fichier ne reçoit plus aucune partie.

Réponse au rapport « écarts, doutes et textes manquants » du 6 décembre. Chaque point du rapport reçoit une décision. Elles priment sur les maquettes plus anciennes et sur les choix par défaut des tickets. Les tickets qui en découlent sont T27a à T27f dans `docs/backlog.md`.

Ce qui a changé côté design :

- **Jetons ajoutés** à `docs/design-system/tokens.json` : `control-xl` (48 px), `field-touch` (16 px), `display-sm` (20 px), `warning-tint` et `on-warning-tint` (état « À valider »), `danger-border`.
- **Règles de conception** ajoutées en fin de `docs/design-system/README.md` : tailles selon l'écran, couleurs des états, danger, fenêtres de dialogue, retours, rédaction.
- **Toutes les maquettes ramenées sur les jetons**, avec les arrondis que le code avait déjà choisis (6 → 8, 10 → 12, 14 → 16, 18 → 20, 22 → 24, 28 → 24, 48 → 40, etc.). Les écarts de quelques pixels entre maquettes et code disparaissent.
- **Contrôle automatique** : `python3 docs/maquettes/check_tokens.py` vérifie couleurs, tailles de texte, marges et rayons de toutes les maquettes ; les 56 passent. Toute nouvelle maquette doit le passer.
- **Maquettes corrigées** : Accounts, AccessDenied, ConnectAccount, Dashboard, Login, Main, MobileCompose, MobileLogin, MobileMenu, PublishFailed, Review, Sidebar, et les planches du 5 décembre.

## 1. Design system

| Point | Décision |
| --- | --- |
| 1.1 Hauteurs au-delà de 44 px | Nouveau jeton `control-xl` (48 px) pour boutons, champs, listes déroulantes et lignes de menu **sur téléphone** (moins de 768 px). Ordinateur et tablette restent à `control-lg` (44). Les maquettes sont redessinées : bouton démo de Login à 44, ligne de mention de Main à 44 ; MobileLogin, MobileCompose (bouton du bas et « Programmation »), MobileMenu, MobileInvitation, MobileTeamRoles à 48. La constante de 56 px de MobileCompose disparaît. |
| 1.2 Texte des champs sur téléphone | Nouveau style `field-touch` (16 px sur 24) pour le texte saisi dans les champs sous 768 px. |
| 1.3 Ronds, pastilles, avatars | Les valeurs codées sont retenues : ronds d'icône de dialogue et d'état vide 44 px, pastilles de réseau `badge-md` / `badge-sm` / `badge-xs` selon la règle du README, avatar du menu 44 px. Pas de nouveau jeton. Icône du bandeau de démo sur téléphone : 16 px. |
| 1.4 Espacements | Arrondis du code retenus et appliqués aux maquettes. 40 px reste la plus grande marge, pages légales et AccessDenied compris. |
| 1.5 « À valider » | Nouveaux jetons `warning-tint` et `on-warning-tint`. `signal` ne sert plus à un état : à changer dans StatusPill et partout où « À valider » prend `signal`. |
| 1.5 Bordures de danger (#E3A58C, #F1C9B8, encadré « Déconnecter ce compte ») | Nouveau jeton `danger-border`. Fond de l'encadré de déconnexion : `danger-tint`. |
| 1.5 Ligne en échec de PublishFailed | `surfaceMuted`, comme codé. |
| 1.5 Jours hors du mois | `inkMuted`, comme codé (la couleur dessinée ne passait pas le contraste). |
| 1.5 Jour choisi de la tablette, « Aperçu » enfoncé | `accentTint` (sélection). |
| 1.5 Squelettes | `surfaceSunken`, partout (le code prend `border` aujourd'hui : à changer). |
| 1.5 Autres couleurs du tableau | Le choix codé est retenu. |
| 1.6 Typographie | Nouveau style `display-sm` (20 px) pour les intertitres des pages légales. Titre des pages légales : `display-xl`. Tout le reste : le choix codé est retenu (« Fanal » de l'e-mail en `wordmark` 22 px, titre d'AccessDenied en `display-md`, etc.). |
| 1.7 Rayons, bordure de 2 px, dialogue de 600 px | Choix codés retenus. |
| 1.7 Mouvement | Pas de jeton : les durées restent des constantes du kit. La marque de chargement tourne, y compris dans DashboardLoading. Tout s'arrête avec `prefers-reduced-motion`. |
| 1.7 Points de suspension sur plusieurs lignes | **Obligatoires** (Drafts, dialogue Scheduled, FullPreview). Un utilitaire `lineClamp(n)` dans `@fanal/ui` utilise `-webkit-line-clamp` avec une exception de lint locale et commentée ; c'est la seule technique qui marche dans tous les navigateurs. |
| 1.7 Trait des icônes | 1,8 partout. |
| 1.8 Conventions de dialogue | **Le kit a raison** et devient la règle écrite du README : en-tête à gauche avec croix, boutons à droite, action principale à droite, pas de ligne sous l'en-tête, panneau avec « Fermer » sur téléphone. Scheduled, Published, ConnectAccount, AccountSettings, MobileCompose et la fenêtre de remise à zéro suivent le kit. Exception : les fenêtres bloquantes (session expirée, démo remise à zéro) n'ont pas de croix. |
| 1.9 Genre | Les rôles gardent leur nom : « Administrateur », « Rédacteur », « Lecteur ». Les phrases évitent l'accord : « Un e-mail prévient Hugo. » remplace « Hugo est prévenu. ». Maquettes corrigées. |

## 2. Contradictions

| Point | Décision |
| --- | --- |
| 2.1.1 E-mail sous 480 px | **Les dessins ont raison** : la carte garde ses coins et une marge de 16 px. La règle écrite d'EmailTemplate est corrigée. À changer dans le code. |
| 2.1.2 Salutation | **Nom complet partout** (« Bonjour Hugo Martin, »), jamais de prénom deviné. Maquettes Emails corrigées. Le toast de bienvenue de l'invitation ne prend plus le premier mot : titre « Bienvenue dans Maison Lumen », texte « Vous avez rejoint l’espace avec le rôle rédacteur. » (sans nom d'espace : « Bienvenue », « Vous avez rejoint l’équipe »). |
| 2.1.3 Durée des essais | Le code a raison. PublishFailed corrigée : « entre 10 h 00 et 10 h 36 », « 5 tentatives, la dernière à 10 h 36 ». |
| 2.1.4 Chiffres des maquettes | Le vrai compte, comme codé. Les chiffres des maquettes sont des exemples. |
| 2.1.5 Stats, période | Comme codé : la période finit la veille ; 90 jours couvrent les semaines qu'ils touchent. |
| 2.1.6 Sidebar | L'entrée existe pour les admins : « À valider » avec son compteur, dans la barre latérale comme dans le rail. « Publications à valider » reste le nom de la page et de l'entrée du menu du téléphone. Sidebar corrigée. |
| 2.1.7 « à jour » ou « connectés » | **« connectés » partout.** Page Comptes : « 5 comptes connectés », « 5 comptes, 1 à reconnecter », « Aucun compte connecté ». Tableau de bord : « 4 autres comptes connectés. », « 1 autre compte connecté. », « 5 comptes connectés. », « Aucun compte connecté. ». L'intitulé « Résumé par réseau » de `textes.md` est corrigé en « Résumé du haut de la page Comptes ». |
| 2.2 Maquettes à mettre à jour | Faites : Accounts, ConnectAccount, PublishFailed, AccessDenied suivent `textes.md`. |

## 3. Écran par écran

Tout ce qui n'est pas dans ces tableaux est **validé tel que codé**, textes manquants compris : ils deviennent les textes officiels.

### Connexion et démo

| Point | Décision |
| --- | --- |
| Bouton « Continuer avec Google » des maquettes Login et MobileLogin | Masqué tant que T25 n'est pas fait. |
| Fenêtre « La démo a été remise à zéro » | Ordre du kit : « Aller à la connexion » à gauche, « Rouvrir la démo » à droite. Maquette corrigée. |
| Menu du téléphone en démo | Comme codé : il garde ses sections et la version. Note ajoutée à MobileDemo. |
| Profil sur téléphone | Comme codé : le profil habituel, avec les textes de la démo. Note ajoutée à MobileDemo. |
| Bandeau | Il défile avec la page. Sa marge haute de 38 px disparaît de la maquette (12 px). |

### Équipe et invitation

| Point | Décision |
| --- | --- |
| Admin qui change son propre rôle | Toast « Vous êtes maintenant rédacteur. » (ou « lecteur. ») après la confirmation. Ajouté à TeamRoles. |
| Phrases de rôle de l'invitation | Admin : « Vous gérez l’équipe et les comptes, et validez les publications avant leur envoi. » Rédacteur sans validation : « Vous écrivez et programmez des publications. » Lecteur : texte codé, gardé. |
| Mot de passe incorrect (invitation) | Texte de la maquette : « Mot de passe incorrect. Vérifiez-le ou choisissez « Mot de passe oublié ? ». » |
| « Aucune maquette ne dessine » le lien expiré | Erreur du rapport : Invitation le dessine (cadre « Lien expiré, déjà utilisé ou remplacé »). Le code est conforme. |

### Validation

| Point | Décision |
| --- | --- |
| Étiquette « De retour » | **Abandonnée.** Retirée de ReviewUndo. |
| E-mail quand une décision déjà annoncée est annulée | Pas d'e-mail : l'auteur recevra celui de la décision suivante. |
| « Annuler ma décision » en rouvrant la publication | **À faire** : le bouton s'affiche chaque fois que l'API dit que l'admin connecté peut annuler (`can_cancel_decision`), pas seulement juste après la décision. |
| « La publication est partie le … » quand la date est passée | **Faux si l'envoi a échoué.** Nouveau texte : « La date prévue de la publication est passée. Votre décision ne peut plus être annulée. » ReviewUndo corrigée. |
| Bouton « Soumettre pour validation » sans explication | Ajouter sous le bouton, pour un rédacteur avec validation : « Un administrateur relira cette publication avant son envoi. » |
| Statut dans le calendrier | Une publication qui attend la validation s'affiche « À valider » (`warning-tint`), plus « Programmée ». Une publication renvoyée reste « Brouillon ». |

### Éditeur

| Point | Décision |
| --- | --- |
| Titre d'un brouillon repris | « Modifier le brouillon ». En lecture seule : « Publication ». |
| Réponse du Simulateur après le dernier essai | « Refus simulé : le réseau n’a pas accepté la publication. » (sans « Fanal réessaie », faux une fois les essais finis). Pendant les essais, le texte avec « Fanal réessaie. » reste. |

### Calendrier

| Point | Décision |
| --- | --- |
| Semaine : publications avant 8 h ou après 19 h | **Ne plus les déplacer** : une ligne « Avant 8 h » en haut et une ligne « Après 19 h » en bas de la grille listent ces publications avec leur vraie heure. |

### Comptes, statistiques, pages légales

| Point | Décision |
| --- | --- |
| Plus de 12 créneaux | Le champ disparaît et laisse « 12 créneaux au plus. » |
| Fermer les paramètres d'un compte sans enregistrer | Comme codé, sans confirmation. |
| « Reconnecter » depuis le tableau de bord | **À faire** : ouvre directement le dialogue Reconnect du compte, sur `/comptes`. |
| Période des statistiques | **À faire** : gardée dans l'adresse (`?periode=7j`, `30j`, `90j`). |
| Liens légaux de la case des conditions | Ouvrent un nouvel onglet ; leur nom accessible se termine par « (nouvel onglet) ». |
| Membre connecté sur une page légale | La barre du haut montre « Retour à l’application » (vers `/`) au lieu de « Se connecter ». |

### E-mails

| Point | Décision |
| --- | --- |
| Phrases de rôle de l'invitation | Admin : « vous inviterez des membres, gérerez les comptes et validerez les publications. » Lecteur : « vous lirez les publications de l’espace, sans en créer. » Ajoutées aux variantes d'Emails. |
| Espaces insécables | Dans le HTML et dans le texte brut. |

## 4. Fonctions dessinées mais non faites

| Fonction | Décision |
| --- | --- |
| « De retour » | Abandonnée. |
| Étape « Choisir les comptes » de ConnectAccount | Abandonnée : une connexion apporte un compte. Le parcours en deux étapes du code est le bon. |
| Heures toutes faites des créneaux | Abandonnées : le champ « Heure du nouveau créneau » suffit. |
| Reconnect depuis le tableau de bord | À faire (T27d). |
| Pages propres au téléphone (profil court de démo, page Équipe, écran de fin simple) | Abandonnées : le code garde les écrans du bureau adaptés. |
| Durée des vidéos | Abandonnée tant que l'API ne la connaît pas. |

## 5. Pour Adam

Inchangé : les `[À COMPLÉTER PAR ADAM]` des pages légales et l'expéditeur des e-mails restent à fournir par Adam.

## 6. Écarts relevés au T27a

Les 7 lignes notées dans `ecarts.md` pendant le T27a, tranchées le 6 décembre. Les maquettes concernées sont corrigées ; `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| Boutons avec texte sur téléphone à 48 px (MobileReviewUndo, MobileHome, MobileCalendar, MobileLegal, fenêtre de remise à zéro de MobileDemo) | Le code a raison. Maquettes redessinées à 48 px. | Rien à changer |
| Boutons icône sur téléphone | Restent à 44 px. La règle « Tailles selon l’écran » le précise maintenant, avec les actions des notifications et les liens de texte. | Rien à changer |
| Évènement « À valider » dans le calendrier | Le code a raison. Calendar le montre (« Idées cadeaux de Noël », le 15). | Rien à changer |
| Compteurs du mois et publications à valider | **Quatrième compteur « À valider »**, en grille de deux sur deux : Programmées, À valider, Brouillons, Publiées. Une publication à valider n’est comptée qu’ici. | À faire (T27b) |
| Contour d’un message de fil trop long | Le code a raison (`danger-strong`, contour de champ en erreur). Thread corrigée. | Rien à changer |
| Fond de l’encadré « Déconnecter ce compte » | Le code a raison (`danger-tint`). AccountSettings corrigée. | Rien à changer |
| Boutons de la fenêtre « Session expirée » | **La règle s’applique** : les deux boutons à droite, « Changer de compte » (secondaire) à gauche de « Se reconnecter ». SessionExpired corrigée. | À faire (T27b) |

## 7. Écarts relevés aux T27b à T27e

Les 13 lignes notées dans `ecarts.md` pendant les T27b à T27e, tranchées le 6 décembre. Douze valident le code tel qu'il est : elles complètent les maquettes et font foi au même titre qu'elles. `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| Fil d’Ariane de l’éditeur : « Publications / Modifier le brouillon », « Publications / Publication » | Validé : le fil d’Ariane finit par le titre de la page. | Rien à changer |
| Copie d’une publication publiée (semaine du calendrier) titrée « Modifier le brouillon » | Validé : tout brouillon enregistré porte ce titre. | Rien à changer |
| Titre de l’onglet de l’éditeur | **L’onglet suit le titre de la page** : « Fanal, nouvelle publication », « Fanal, modifier le brouillon », « Fanal, publication ». | À faire (T28) |
| Phrase sous « Soumettre pour validation » | Validé : en `caption` `ink-muted`, alignée à droite sous les boutons de l’en-tête, centrée sous le bouton du bas sur téléphone, reliée au bouton par `aria-describedby`, absente de l’aperçu plein écran. | Rien à changer |
| « Un e-mail prévient l’auteur. » quand l’auteur n’a plus de nom | Validé. | Rien à changer |
| Toast de bienvenue sans rôle connu : « Vous avez rejoint l’espace. » (« … l’équipe. » sans nom d’espace) | Validé. | Rien à changer |
| « 12 créneaux au plus. » à la place du champ, avec le focus après le douzième créneau | Validé. | Rien à changer |
| Lignes « Avant 8 h » et « Après 19 h » de la semaine, seulement si la semaine en a besoin ; 19 h 00 reste dans les heures ; publications empilées, une heure (56 px) chacune ; hauteur commune à tous les jours | Validé. | Rien à changer |
| Nom de ces lignes en `micro` `ink-muted` dans la colonne des heures, filet `border` au-dessus et au-dessous | Validé. | Rien à changer |
| Titre des e-mails sous 480 px en `display-sm` (20 / 26 px) | Validé : le jeton prime sur l’interligne dessiné. | Rien à changer |
| Logo des pages légales vers `/`, nommé « Fanal, retour à l’application », pour un membre connecté | Validé. | Rien à changer |
| Pages légales rechargées ou ouvertes dans un nouvel onglet : « Se connecter », comme pour un visiteur | Validé : pas d’appel à l’API sur une page publique. | Rien à changer |
| Nom accessible de la case des conditions sans « (nouvel onglet) » | Validé. | Rien à changer |

## 8. Écart du correctif de focus de l’éditeur

| Écart | Décision | Code |
| --- | --- | --- |
| Anneau de focus autour de tout le cadre de l’éditeur (barre d’outils et médias compris), 2 px `accent` décalé de 2 px, au lieu du contour de la seule zone du texte | Validé : c’est le focus d’un champ, appliqué au cadre qui contient la zone du texte. | Rien à changer |


## 9. Écarts relevés au T29a (Storybook)

Les 7 lignes notées dans `ecarts.md` pendant le T29a, tranchées le 6 décembre. SbWelcome, SbStory, SbButtonDocs et SbBrand sont corrigées ; `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| Pied de la barre latérale (« Fanal · Maison Lumen », « Application ») | Validé : pas de pied. Le lien « Application » vit dans la barre d’outils, à droite, et s’ouvre dans un nouvel onglet. Maison Lumen reste présentée sur l’Accueil. Maquettes redessinées. | Rien à changer |
| Logo par `brandTitle` en HTML (logo 128 × 32 puis « v0.1.0 ») au lieu de `brandImage` | Validé : c’est le seul moyen de garder la version à côté du logo. Tableau du thème de SbBrand corrigé. | Rien à changer |
| `appContentBg` en `nav` | Validé : le panneau des contrôles doit rester lisible. Les pages de documentation gardent leur fond `surface`, posé par le T29b. Tableau corrigé. | Rien à changer |
| Textes anglais de l’interface Storybook | Validé pour ce que Storybook dessine lui-même : recherche « Find components », onglets « Controls », « Actions », « Interactions », « Accessibility », colonnes du panneau, infobulles. Maquettes redessinées avec ces textes. Deux limites : le menu des thèmes affiche « Clair » ou « Sombre », **sans « theme »** ; et tout ce que nous écrivons reste en français, y compris le tableau des propriétés des pages de composant (T29c), qui ne reprend pas le bloc anglais `ArgTypes` de Storybook. | À faire (T29a, reprise ; T29c) |
| Story « Danger » de Button absente | **Button reçoit deux variantes de danger.** Les maquettes en dessinent déjà dix exemplaires, codés un par un dans l’app. « Danger contour » (`dangerOutline`) ouvre une action destructrice depuis une page : « Se déconnecter », « Déconnecter », « Quitter la démo », « Quitter ». « Danger » (`danger`) la confirme, à droite du pied d’une fenêtre de confirmation : « Supprimer », « Oui, déconnecter », « Devenir rédacteur ». Nouveau jeton `on-danger-strong` (#FFFFFF en clair, #15181C en sombre). Règle « Danger » du README et fiche Button mises à jour. TeamRoles et MobileTeamRoles passent « Devenir rédacteur » en Danger, DemoProfile prend la bordure `danger-border`. | À faire (T30) |
| Noms des stories choisis en codant | Validés, sauf « Pointillés » qui devient « Pointillé », comme dans la fiche Button. La navigation de SbStory et SbButtonDocs montre maintenant la liste réelle de Button, avec Danger et Danger contour. | À faire (T29a, reprise) |
| Story « Principal » de Field : menu « Fuseau horaire » du Profil | Validé. | Rien à changer |

Ajout hors écarts : le site garde l’icône de Fanal partout. `favicon.ico` (16, 32 et 48 px, tiré de `favicon.svg`) rejoint les ressources, pour les anciens navigateurs, les favoris et les lecteurs de flux qui demandent `/favicon.ico` sans lire la page. Le site en ligne montre encore l’ancien Storybook : l’icône n’y apparaîtra qu’une fois le T29a fusionné et déployé, et cette vérification fait partie de la reprise.

## 10. Écarts relevés au T30 (boutons de danger)

Les 3 lignes notées dans `ecarts.md` pendant le T30, tranchées le 7 décembre. `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| Marge de « Oui, déconnecter » (AccountSettings) : 16 px, contre 20 px pour les autres boutons Danger | Validé : 20 px (`space[5]`) pour tout bouton Danger. AccountSettings corrigée. | Rien à changer |
| Carte d’un compte à reconnecter (Accounts) et réponse d’un réseau en échec (PublishFailed) gardés tels quels | Validé : ce sont des encadrés de danger, pas des boutons ; « Reconnecter » reste un bouton principal. La liste du T30 les citait à tort. | Rien à changer |
| Fenêtre « Quitter sans enregistrer ? » (SystemFeedback) jamais codée | **La maquette est retirée.** Le texte en cours est enregistré automatiquement et garde sa place dans l’onglet (`sessionStorage`), même après un changement d’écran ou un rechargement : il n’y a rien à perdre, donc rien à confirmer. SystemFeedback ne montre plus que les bannières, les notifications, les erreurs de champ et les états vides. La règle « Danger contour à côté d’une action principale sûre » reste dans le README, sans exemple. | Rien à changer |

## 11. Écarts relevés au T29b (accueil et fondations du Storybook)

Les 9 lignes notées dans `ecarts.md` pendant le T29b, tranchées le 7 décembre. SbWelcome, SbColors et SbButtonDocs sont corrigées ; `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| `on-danger-strong` absent de SbColors, rangé par le code dans le groupe États | Validé : groupe États, juste après `danger-strong`. SbColors montre maintenant 36 cartes. | Rien à changer |
| Pastilles du bandeau, numéros des étapes et couleurs de la carte Couleurs à 24 px (`badgeSm`) au lieu de 28 | Validé : une valeur hors jetons ne se garde pas. SbWelcome redessinée à 24 px. | Rien à changer |
| « Commencer » : trois cartes de même largeur, code de l’étape 2 qui défile | **Refusé.** Un code à copier ne doit pas défiler. Les trois étapes s’empilent, chacune sur toute la largeur de la colonne : numéro, titre et phrase dans une colonne de 320 px à gauche, code à droite sur le reste. SbWelcome redessinée. | À faire (T29b, reprise) |
| Carte Icônes : calendrier à la place de « envoyer », absent du kit | Validé : la page ne montre que des icônes du kit. Même correction dans SbButtonDocs (« Avec icône » devient « Programmer » avec le calendrier). | Rien à changer |
| Flèches, lien externe et dessins des principes dans `DocIcon`, propre aux pages de documentation | Validé : ces icônes ne servent pas l’app et n’entrent pas dans le kit. | Rien à changer |
| Page Espacements et rayons, sans maquette | Validée telle que codée, textes compris (« Espacements », « Rayons », colonnes « Jeton », « Exemple », « Usage »). Elle fait foi. | Rien à changer |
| Page Icônes, sans maquette | Validée, avec une précision : les noms des icônes sont ceux du code, en anglais, et un nom français ne trouve rien. L’état vide devient « Aucune icône ne porte ce nom. Les noms sont en anglais, comme dans le code. » Le champ garde « Rechercher une icône ». | À faire (T29b, reprise) |
| Page Logo, sans maquette | Validée telle que codée. Pas de lien de téléchargement : les fichiers sont dans le dépôt. | Rien à changer |
| Page Accessibilité et sa section « Le vérifier », sans maquette | Validée telle que codée. | Rien à changer |

## 12. Écarts relevés à la reprise du T29b et au T29c (pages des composants)

Les 12 lignes notées dans `ecarts.md`, tranchées le 7 décembre. SbButtonDocs est corrigée ; `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| « Commencer » en colonne étroite : sous 664 px, texte au-dessus du code, écart de 12 px | Validé. | Rien à changer |
| Barre de l’aperçu : « Thème clair » sans « 1440 px » | Validé : une largeur affichée doit être vraie. Maquette corrigée. | Rien à changer |
| « Afficher le code » haut de 44 px, toute la hauteur de la barre | Validé. Maquette corrigée. | Rien à changer |
| « Masquer le code » quand le code est ouvert | Validé. La maquette montre maintenant l’état ouvert. | Rien à changer |
| Bloc de code de Storybook avec son bouton « Copy » | **Refusé.** Les pages de documentation sont à nous et entièrement en français. Le code s’affiche dans notre propre bloc, collé sous la barre : fond `nav`, texte `surface`, police monospace de 13 px, retour à la ligne comme sur l’Accueil, jamais de défilement horizontal. Bouton « Copier » en haut à droite, 44 px de haut, texte `on-nav-muted`. Après un clic, il affiche « Copié » pendant 2 secondes, annoncé aux lecteurs d’écran. Le texte copié est la source de la story que Storybook fournit déjà. | À faire (T29d) |
| Aperçu de 200 px et tuiles de 96 px au minimum, marge de 8 px dans les tuiles | Validé : une story plus haute agrandit son cadre. Maquette corrigée. | Rien à changer |
| Variantes de Button : les 10 stories, sans « Avec icône » ni « Pleine largeur » | Validé : la grille montre les vraies stories. Maquette corrigée, dans l’ordre de `storybook.md`. | Rien à changer |
| « Propriétés » : phrase raccourcie, vraies propriétés, valeurs des types dans l’ordre alphabétique | Validé. Maquette corrigée (`type` ajouté, `fullWidth` retiré). | Rien à changer |
| Pastilles de « Jetons utilisés » à 24 px (`badge-sm`) | Validé, comme sur l’Accueil. Maquette corrigée. | Rien à changer |
| Description tirée de `parameters.docs.description.component`, en français | Validé : les commentaires du code restent en anglais. `storybook.md` corrigé. | Rien à changer |
| Liens : pas de « Fiche du design system » pour les 9 composants sans fiche ; maquette choisie par composant | Validé, liste comprise. Un lien n’apparaît que s’il mène quelque part. | Rien à changer |
| Pages des 18 autres composants sur le modèle de Button (colonnes des variantes, cadre de 480 px des dialogues, cadre étroit des stories « Téléphone ») | Validé. | Rien à changer |

## 13. Écarts relevés au T29d (bloc de code) et au T25b (connexion avec Google)

Les 8 lignes notées dans `ecarts.md`, tranchées le 8 décembre. `ecarts.md` est vidé.

| Écart | Décision | Code |
| --- | --- | --- |
| Code du bloc en style `label` (13 px sur 18 px) au lieu d’un interligne de 1,6 | Validé : même style que le code de l’Accueil. | Rien à changer |
| « Copier » flottant à droite, première ligne qui passe à la ligne avant lui, marge de 40 px ensuite | Validé : le code ne passe jamais sous le bouton. | Rien à changer |
| « Copier » en `on-nav` au survol | Validé. | Rien à changer |
| Anneau de focus de « Copier » tracé à l’intérieur, dans l’`accent` du thème sombre | Validé, et la règle est précisée pour tout le kit : sur un fond `nav`, l’anneau prend l’`accent` du thème sombre (#4FBFAE), seul à dépasser 3:1 sur ce fond ; quand un bord ou un cadre le couperait, il se trace à l’intérieur. « Règles de conception » du README mises à jour. | Rien à changer |
| Copie refusée par le navigateur : le bouton reste « Copier », sans rien dire | **Refusé.** Un clic sans effet ni message laisse croire à une panne. Si la copie échoue, le bouton affiche « Copie impossible » pendant 2 secondes, annoncé comme « Copié », et le code du bloc est sélectionné, pour que Ctrl+C ou Cmd+C suffise. « Copié » garde l’icône de copie : validé. | À faire (issue) |
| Marque « G » de 24 px (`badge-sm`), 12 px du libellé | Validé. | Rien à changer |
| Attente : bouton gris du kit, « Connexion avec Google… » | Validé. | Rien à changer |
| Échecs de la connexion avec Google : encadré sous le bouton, tons et textes | Validé, place et tons compris. Un texte change : « Ce compte n’appartient à aucun espace de travail. » ne dit pas quoi faire et devient « Ce compte n’appartient à aucun espace de travail. Demandez une invitation à un administrateur de votre équipe. » Les autres textes sont validés tels quels. | À faire (issue) |
