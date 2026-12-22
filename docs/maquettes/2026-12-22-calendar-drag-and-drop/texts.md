# Texts of the move

Final French texts, the only language of the app. Nothing existing is replaced: every line is new,
except where the remark says that it is reused. The dates and the title are examples. A date in a
sentence is written « jeudi 3 décembre à 12 h 00 »; the year is added when it is not the current one.
The spaces inside the quotes, before « : » and inside the dates and times are non-breaking.

## 1. The action

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier, détail | Bouton après « Modifier » | « Déplacer » | |
| Calendrier, détail | Bouton à la place de « Modifier », quand le motif est affiché | « Annuler la programmation » | Rédacteur soumis à validation, publication validée (#219) |
| Calendrier, tablette | Bouton de chaque ligne du jour | « Déplacer » | Nom accessible : « Déplacer « Portrait de verrier » » |
| Calendrier, téléphone | Bouton d’icône de chaque carte | aucun texte visible | Nom accessible : « Déplacer « Portrait de verrier » » |

## 2. The dialog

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

## 3. While dragging

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Mois | Place laissée | « 09:30 · Déplacement » | |
| Mois | Jour passé, visé | « Jour passé » | |
| Mois | Jour d’un autre mois, visé | « Autre mois » | |
| Semaine | Créneau passé, visé | « Heure passée » | Sous la carte tenue, ou au-dessus en bas de la fenêtre ; aussi pour « Avant 8 h » et « Après 19 h » passés |
| Mois, semaine | Publication en cours d’enregistrement | « Enregistrement… » | Après 300 ms |
| Tous les écrans | Carte compacte tenue | « Samedi 5 décembre à 12 h 00 » | Sous le titre ; la date d’origine hors de toute cible |
| Tous les écrans | Carte compacte tenue, cible refusée | « Mercredi 2 décembre, jour passé » | Sous le titre, après l’icône ; de même « autre mois » et « heure passée » |

## 4. Toasts: nothing was moved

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

## 5. Toasts: result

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

## 6. Screen readers only

| Écran | Emplacement | Texte | Remarque |
| --- | --- | --- | --- |
| Calendrier | Publication prise | « « Portrait de verrier » : déplacement commencé, depuis jeudi 3 décembre à 12 h 00. » | |
| Calendrier | Cible | « samedi 5 décembre, 12 h 00 » | À chaque changement de cible |
| Semaine | Cible « Avant 8 h » ou « Après 19 h » | « samedi 5 décembre, après 19 h » | De même « avant 8 h » ; l’heure se choisit dans la fenêtre |
| Calendrier | Cible refusée | « mercredi 2 décembre, jour passé » | Même raison que le texte visible |
| Calendrier | Retour sur la place d’origine | « jeudi 3 décembre, place d’origine » | En y revenant, pas au début du déplacement |
| Calendrier | Déplacement abandonné | « Déplacement abandonné. » | Échap, dépôt hors des cibles ou sur la place d’origine |
| Calendrier | Résultat | le texte du message affiché | Une seule annonce |
