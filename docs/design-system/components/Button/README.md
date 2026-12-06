# Button

Bouton texte de Fanal, en trois rôles : principal (accent), secondaire (contour) et discret.

- **Principal** (`fn-btn fn-btn--primary`) : une seule fois par zone, pour l'action que l'écran sert à faire (« Programmer », « Insérer le fil »).
- **Secondaire** (`fn-btn`) : les autres actions (« Enregistrer le brouillon », « Annuler »).
- **Signal** (`fn-btn fn-btn--signal`) : réservé au bouton « Nouvelle publication » de la barre latérale.
- **Pointillé** (`fn-btn fn-btn--dashed`) : ajouter un élément à une liste (« Ajouter une réponse », « Ajouter un média »).
- **Discret** (`fn-btn fn-btn--ghost`) : action mineure dans une ligne (« Retirer »).
- **Danger** (`fn-btn fn-btn--danger`) : confirme une action destructrice, à droite du pied d’une fenêtre de confirmation (« Supprimer », « Oui, déconnecter »). Fond `danger-strong`, texte `on-danger-strong`.
- **Danger contour** (`fn-btn fn-btn--danger-outline`) : ouvre une action destructrice depuis une page (« Se déconnecter », « Déconnecter », « Quitter la démo »), ou la propose à côté d’une action principale sûre (« Quitter » à gauche de « Enregistrer le brouillon »). Texte `danger`, bordure `danger-border`.

Les deux vont de pair : le contour ouvre la confirmation, le plein la valide (règle « Danger » du README).

Libellé : verbe à l'infinitif, sans point. Hauteur `control-lg`. Peut être un `<a>` quand il mène à un autre écran.
