# Textes retenus

Textes absents des maquettes, écrits pendant le développement puis validés ou remplacés le 5 décembre 2026. Rendu visuel : `ScreenTexts.dc.html`. Pour chaque ligne « remplacé », reporter le texte retenu dans les constantes de texte de la fonctionnalité concernée (ticket T23h).

| Écran | Emplacement | Texte actuel | Texte retenu | Remarque |
| --- | --- | --- | --- | --- |
| Éditeur | Sous « Publier sur » | « Choisissez au moins un compte. » | gardé |  |
| Éditeur | Sous le texte | « Écrivez le texte de la publication. » | gardé |  |
| Éditeur | Sous la date (mode Programmer) | « Choisissez une date et une heure. » | gardé |  |
| Éditeur | Sous la date, heure passée | « Choisissez une date et une heure à venir. » | « Cette heure est passée. Choisissez une date et une heure à venir. » |  |
| Éditeur | Sous le texte, à l’envoi | « Ce texte est trop long pour un des réseaux choisis. » | « Texte trop long pour X : retirez 12 caractères ou découpez-le en fil. » | Plusieurs réseaux : « Texte trop long pour LinkedIn et X : raccourcissez-le ou découpez-le en fil. » Même formule que le compteur de SystemFeedback. |
| Éditeur | Notification | « Impossible d’envoyer la publication. » | gardé | Avec « Réessayer ». |
| Éditeur | Bulle du bouton de mise en forme | « Les réseaux ne publient que du texte brut : la mise en forme n’est pas disponible. » | « Les réseaux publient du texte brut : pas de gras ni d’italique. » |  |
| Éditeur | Liste des hashtags, vide | « Aucun hashtag pour l’instant : ceux de vos publications apparaîtront ici. » | « Aucun hashtag pour l’instant. Ceux de vos publications apparaîtront ici. » |  |
| Éditeur | Liste des mentions, erreur | « Impossible de charger les comptes à mentionner. » | gardé | Ajouter un lien « Réessayer » à la suite. |
| Soumission pour validation | Bouton principal d’un rédacteur avec validation | « Soumettre pour validation » | gardé |  |
| Soumission pour validation | Titre de la confirmation | « Publication soumise » | gardé |  |
| Soumission pour validation | Texte de la confirmation | « Un administrateur la relira. Une fois validée, elle partira à l’heure prévue. » | gardé |  |
| Soumission pour validation | Texte de la confirmation, suite | « Vous recevrez un e-mail dès sa décision. » | gardé |  |
| Soumission pour validation | Bandeau en haut de l’éditeur | « Camille Roux demande des modifications : « … » » | « Modifications demandées par Camille Roux » | Le titre seul, puis le commentaire dans un bloc cité, comme dans l’e-mail. Le commentaire n’est pas retouché. |
| Programmation et échecs | Notification | « Impossible d’annuler la programmation. Réessayez dans un instant. » | gardé |  |
| Programmation et échecs | Encadré, annulation refusée | « La programmation ne peut plus être annulée : la publication est peut-être déjà partie. » | « Trop tard pour annuler : la publication est en cours d’envoi ou déjà partie. » |  |
| Programmation et échecs | Statut de la publication | « Échec sur 2 réseaux » | gardé | Singulier : « Échec sur 1 réseau ». |
| Programmation et échecs | Détail d’un réseau en échec | « 1 tentative à 10 h 00 » | gardé | Pluriel : « 5 tentatives, la dernière à 10 h 15 ». |
| Programmation et échecs | Statut pendant une relance | « Nouvel essai en cours » | gardé |  |
| Programmation et échecs | Encadré, relance refusée | « Cette publication ne peut plus être relancée telle quelle : elle n’est plus en échec. » | « Cette publication n’est plus en échec. Rechargez la page pour voir son état. » |  |
| Calendrier | Colonne « À venir », vide | « Rien de prévu d’ici la fin du mois. » | gardé |  |
| Calendrier | Vue semaine, vide | « Aucune publication cette semaine. » | gardé |  |
| Calendrier | Lien de retour depuis une publication | « Retour au calendrier » | gardé |  |
| Validation | Lien de retour | « Retour à la validation » | « Retour aux publications à valider » | Reprend le nom de la page dans le menu. |
| Validation | Encadré, décision déjà rendue | « Cette publication a déjà reçu une décision. » | « Cette publication a déjà reçu une décision. Rechargez la page pour la voir. » |  |
| Validation | Encadré, date passée | « Sa date prévue est passée : demandez des modifications pour la replanifier. » | « Sa date prévue est passée. Demandez des modifications pour que Hugo Martin choisisse une nouvelle date. » |  |
| Validation | Auteur d’un compte supprimé | « Un ancien membre » | gardé |  |
| Validation | Sous le titre | « Soumise hier à … » | « Soumise hier à 17 h 42 » | Aujourd’hui : « Soumise aujourd’hui à 09 h 05 ». Plus ancien : « Soumise le lundi 30 novembre à 17 h 42 ». |
| Équipe et accès | Sous l’adresse, invitation | « Cette personne fait déjà partie de l’équipe. » | gardé |  |
| Équipe et accès | Sous l’adresse, invitation | « Cette adresse a déjà un compte dans un autre espace de travail. » | « Cette adresse a déjà un compte dans un autre espace de travail. Fanal ne permet qu’un espace par compte. » |  |
| Équipe et accès | Après « Demander l’accès rédacteur » | « Demande envoyée. Vous recevrez un e-mail dès sa réponse. » | gardé | Avec le nom quand l’API le donne : « Demande envoyée à Camille Roux. » |
| Équipe et accès | Sous les boutons, 409 access-not-needed | « Votre rôle vous permet déjà de créer des publications : rechargez la page. » | gardé |  |
| Équipe et accès | Sous les boutons, 409 no-admin | « Votre espace de travail n’a plus d’administrateur pour recevoir la demande. » | « Votre espace de travail n’a plus d’administrateur pour recevoir la demande. Écrivez à fanal@issoufi.fr. » |  |
| Équipe et accès | Sous les boutons, 429 | « Vous avez déjà envoyé plusieurs demandes aujourd’hui. Réessayez demain. » | « Vous avez déjà envoyé 3 demandes aujourd’hui. Réessayez demain. » |  |
| Comptes réseaux | État d’un compte | « Connexion expirée » | gardé |  |
| Comptes réseaux | État d’un compte | « Connexion expire demain » | « La connexion expire demain » | Et « La connexion expire aujourd’hui ». |
| Comptes réseaux | Résumé du haut de la page Comptes | « 1 compte, à jour » | « 1 compte connecté » | Pluriel : « 3 comptes connectés ». |
| Comptes réseaux | Résumé du haut de la page Comptes | « 1 compte, 1 à reconnecter » | gardé | Pluriel : « 3 comptes, 1 à reconnecter ». |
| Comptes réseaux | Résumé du haut de la page Comptes | « Aucun compte » | « Aucun compte connecté » |  |
| Comptes réseaux | Retour du réseau, refus | « Connexion annulée : le réseau n’a pas autorisé Fanal. » | « Connexion annulée : LinkedIn n’a pas autorisé Fanal. » | Nom du réseau à la place de « le réseau ». |
| Comptes réseaux | Retour du réseau, délai dépassé | « La connexion a pris trop de temps. Recommencez depuis « Connecter un compte ». » | gardé |  |
| Comptes réseaux | Retour du réseau, autre erreur | « Le compte n’a pas pu être connecté. Réessayez. » | gardé |  |
| Comptes réseaux | Notification | « Compte ajouté » | « Compte LinkedIn connecté » |  |
| Comptes réseaux | Notification après « Déconnecter » | « La connexion s’est arrêtée : Fanal ne publie plus sur ce compte. » | « Compte déconnecté : Fanal ne publie plus sur ce compte. » | Si ce message suit une coupure venue du réseau et non de l’utilisateur, garder le texte actuel. |
| Comptes réseaux | Notification, reconnexion | « Le compte n’a pas pu être reconnecté. Réessayez. » | gardé |  |
| Tableau de bord mobile | Compteur des brouillons | « 1 daté » | gardé | Pluriel : « 3 datés ». |
| Tableau de bord mobile | Encadré des comptes | « TikTok : la connexion a expiré. » | gardé | Suivi du lien « Reconnecter », comme sur le tableau de bord bureau. |
| Tableau de bord mobile | Titre de la liste vide | « À valider · 0 » | « À valider » | Pas de compteur quand il vaut 0 ; « Tout est validé. » dessous suffit. |
| Connexion | Sous le bouton, 429 | « Trop de tentatives. Réessayez dans quelques minutes. » | « Trop de tentatives. Réessayez dans 5 minutes. » | Durée lue dans Retry-After, arrondie à la minute supérieure ; « dans 1 minute » au singulier. Sans en-tête : garder « dans quelques minutes ». |
| Description de la page | Balise meta description et og:description | « Fanal programme vos publications sur les réseaux sociaux. Démo technique. » | « Fanal programme vos publications sur Facebook, LinkedIn, YouTube, TikTok et X. Démo technique d’Adam Issoufi. » | 110 caractères, sous la limite d’affichage de 155. |

23 textes remplacés, 27 gardés.

## Textes des nouveaux écrans

Les textes des écrans ajoutés le 5 décembre (invitation, démo, rôles, annulation d’une décision, pages légales, e-mails) sont dans leurs maquettes : `Invitation`, `DemoAccess`, `DemoProfile`, `TeamRoles`, `ReviewUndo`, `LegalNotice`, `Privacy`, `EmailTemplate`, `Emails` et leurs versions mobiles. Changements sur des textes déjà codés :

| Écran | Texte actuel | Texte retenu |
| --- | --- | --- |
| Invitation, bouton d’une adresse avec compte | « Se connecter » | « Se connecter et rejoindre » |
| Invitation, chargement en erreur | page Erreur serveur | carte « Impossible d’ouvrir l’invitation » avec « Réessayer » |
| Invitation, compte d’un autre espace | « Votre compte travaille déjà dans un autre espace de travail. » | même titre, suivi de « Fanal ne permet qu’un espace par compte. Demandez à Camille Roux d’inviter une autre adresse. » |
| E-mails, salutation | « Bonjour Inès Leroy, » (nom complet) | « Bonjour Inès, » (prénom) dans les maquettes ; nom complet gardé tant qu’Adam n’a pas décidé d’un champ prénom |
| E-mails, signature | « Fanal » | pied commun : raison de l’envoi, « Fanal, démo technique d’Adam Issoufi », lien vers la confidentialité |

## Textes du déplacement d’une publication

Les textes du paquet de design du 22 décembre 2026 (#205), repris de [texts.md](2026-12-22-calendar-drag-and-drop/texts.md). Aucun texte existant n’est remplacé : chaque ligne est nouvelle, sauf quand la remarque dit qu’elle est reprise.

Les dates et le titre sont des exemples. Une date dans une phrase s’écrit « jeudi 3 décembre à 12 h 00 » ; l’année s’ajoute quand ce n’est pas l’année en cours. Les espaces à l’intérieur des guillemets, avant « : » et dans les dates et les heures sont insécables.

### L’action

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier, détail | Bouton après « Modifier » | « Déplacer » | |
| Calendrier, détail | Bouton à la place de « Modifier », quand le motif est affiché | « Annuler la programmation » | Rédacteur soumis à validation, publication validée (#219) |
| Calendrier, tablette | Bouton de chaque ligne du jour | « Déplacer » | Nom accessible : « Déplacer « Portrait de verrier » » |
| Calendrier, téléphone | Bouton d’icône de chaque carte | aucun texte visible | Nom accessible : « Déplacer « Portrait de verrier » » |

### La fenêtre

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Déplacer | Titre | « Déplacer la publication » | |
| Déplacer | Description | « « Portrait de verrier » est prévue le jeudi 3 décembre à 12 h 00. » | Sans titre : « Cette publication est prévue le jeudi 3 décembre à 12 h 00. » |
| Déplacer | Champs | « Date », « Heure », « Fuseau horaire », « Créneaux habituels : 09 h 30, 12 h 00, 18 h 00 » | Repris de « Programmer » |
| Déplacer | Ligne avant les boutons | « Samedi 5 décembre à 12 h 00 » | |
| Déplacer | La même, publication quotidienne | « Cette publication se répète chaque jour. Les suivantes partiront à partir du mardi 8 décembre, à 18 h 00. » | Remplace la ligne précédente |
| Déplacer | Sous « Heure », heure passée | « Cette heure est passée. Choisissez une date et une heure à venir. » | Repris de l’éditeur |
| Déplacer | Sous la date, champ vide | « Choisissez une date et une heure. » | Repris de l’éditeur |
| Déplacer | Boutons | « Annuler », « Déplacer » | |
| Déplacer | Bouton pendant l’envoi | « Déplacement… » | |
| Déplacer | Échec | « Impossible de déplacer la publication. Vérifiez votre connexion, puis réessayez. » | Le bouton devient « Réessayer » |
| Déplacer | Croix, nom accessible | « Fermer » | Repris |
| Annuler la programmation | Titre | « Annuler la programmation ? » | |
| Annuler la programmation | Description | « « Portrait de verrier » ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra dans les brouillons. Pour la programmer de nouveau, vous devrez la soumettre pour validation. » | Sans titre : « Cette publication ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra dans les brouillons. Pour la programmer de nouveau, vous devrez la soumettre pour validation. » |
| Annuler la programmation | Suite de la description, publication quotidienne | « Les suivantes ne partiront pas non plus. » | |
| Annuler la programmation | Boutons | « Garder la programmation », « Annuler la programmation » | |

### Pendant le déplacement

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Mois | Place laissée | « 09:30 · Déplacement » | |
| Mois | Jour passé, visé | « Jour passé » | |
| Mois | Jour d’un autre mois, visé | « Autre mois » | |
| Semaine | Créneau passé, visé | « Heure passée » | Sous la carte tenue, ou au-dessus en bas de la fenêtre ; aussi pour « Avant 8 h » et « Après 19 h » passés |
| Mois, semaine | Publication en cours d’enregistrement | « Enregistrement… » | Après 300 ms |
| Tous les écrans | Carte compacte tenue | « Samedi 5 décembre à 12 h 00 » | Sous le titre ; la date d’origine hors de toute cible |
| Tous les écrans | Carte compacte tenue, cible refusée | « Mercredi 2 décembre, jour passé » | Sous le titre, après l’icône ; de même « autre mois » et « heure passée » |

### Messages : rien n’a été déplacé

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier | Essai, publiée | « Cette publication est déjà partie : sa date ne change plus. » | |
| Calendrier | Essai, en cours d’envoi | « Cette publication est en cours d’envoi : sa date ne change plus. » | |
| Calendrier | Essai, en échec | « Cette publication est en échec. Ouvrez-la pour la réessayer ou la modifier. » | |
| Calendrier | Essai, à valider, par un éditeur | « Cette publication est en cours de validation. Seul un administrateur peut changer sa date. » | |
| Calendrier | Essai, validée, par un éditeur soumis à validation | « Une publication déjà validée ne se déplace pas. Annulez sa programmation pour changer la date, puis soumettez-la de nouveau. » | Aussi dans le détail, à la place de « Déplacer » |
| Calendrier | Dépôt sur un jour passé | « Ce jour est passé. Choisissez aujourd’hui ou un jour à venir. » | |
| Calendrier | Dépôt sur un autre mois, ordinateur | « Ce jour est dans un autre mois. Maintenez la publication sur la flèche pour y aller. » | |
| Calendrier | Dépôt sur un autre mois, tablette | « Ce jour est dans un autre mois. Touchez « Déplacer » pour choisir cette date. » | |
| Calendrier | Dépôt sur un créneau passé | « Cette heure est passée. Choisissez une date et une heure à venir. » | Repris de l’éditeur |

### Messages : résultat

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier | Enregistré | « Publication déplacée au samedi 5 décembre à 12 h 00. » | Avec « Annuler » |
| Calendrier | Enregistré, à valider | « Publication déplacée au vendredi 18 décembre à 11 h 00. Elle reste à valider. » | Avec « Annuler » |
| Calendrier | Enregistré, quotidienne | « Publication quotidienne déplacée au mardi 8 décembre à 18 h 00. Les suivantes partiront chaque jour à cette heure. » | Avec « Annuler » |
| Calendrier | Enregistré, quotidienne et à valider | « Publication quotidienne déplacée au mardi 8 décembre à 18 h 00. Elle reste à valider. » | Avec « Annuler » |
| Calendrier | Après « Annuler » | « Déplacement annulé : la publication est de nouveau prévue le jeudi 3 décembre à 12 h 00. » | |
| Calendrier | « Annuler » refusé | « Impossible d’annuler : l’ancienne date est passée. » | Erreur, avec « Fermer » |
| Calendrier | Échec | « Impossible de déplacer la publication. » | Erreur, avec « Réessayer » |
| Calendrier | Changée par quelqu’un d’autre | « Cette publication a changé entre-temps : votre déplacement n’a pas été enregistré. » | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | Partie entre-temps | « Trop tard pour déplacer : la publication est en cours d’envoi ou déjà partie. » | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | En échec entre-temps | « Cette publication est en échec : sa date n’a pas changé. Ouvrez-la pour la réessayer ou la modifier. » | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | Rôle devenu lecteur entre-temps | « Vous avez désormais un accès en lecture : la date n’a pas changé. Demandez l’accès rédacteur à un administrateur. » | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | À valider ou validée, et plus déplaçable par cette personne | le texte de l’essai refusé | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | « Annuler » refusé, publication changée | « Cette publication a changé entre-temps : l’annulation n’a pas été enregistrée. » | Erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | Programmation annulée | « Programmation annulée. La publication est dans les brouillons, à la même date. » | Sans action |
| Calendrier | Annulation de la programmation, partie entre-temps | « Trop tard pour annuler : la publication est en cours d’envoi ou déjà partie. » | Repris de l’éditeur ; erreur, avec « Fermer » ; le calendrier se recharge |
| Calendrier | Annulation de la programmation, autre échec | « Impossible d’annuler la programmation. Réessayez dans un instant. » | Repris de l’éditeur ; dans la fenêtre, qui reste ouverte |

### Lecteurs d’écran seulement

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier | Publication prise | « « Portrait de verrier » : déplacement commencé, depuis jeudi 3 décembre à 12 h 00. » | |
| Calendrier | Cible | « samedi 5 décembre, 12 h 00 » | À chaque changement de cible |
| Semaine | Cible « Avant 8 h » ou « Après 19 h » | « samedi 5 décembre, après 19 h » | De même « avant 8 h » ; l’heure se choisit dans la fenêtre |
| Calendrier | Cible refusée | « mercredi 2 décembre, jour passé » | Même raison que le texte visible |
| Calendrier | Retour sur la place d’origine | « jeudi 3 décembre, place d’origine » | En y revenant, pas au début du déplacement |
| Calendrier | Déplacement abandonné | « Déplacement abandonné. » | Échap, dépôt hors des cibles ou sur la place d’origine |
| Calendrier | Résultat | le texte du message affiché | Une seule annonce |
| Calendrier, mois sur tablette | Nom d’un jour | « jeudi 3 décembre 12:00 · Programmée Portrait de verrier » | La date, puis chaque publication ; la date seule sans publication ; rien hors du mois |
| Calendrier, semaine sur téléphone | Nom d’un jour | « mardi 1er décembre, 1 publication », « jeudi 3 décembre, 2 publications » | La date seule sans publication |
