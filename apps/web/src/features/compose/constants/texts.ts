/** Texts of the editor, word for word from the Main mockup. */
export const COMPOSE_TEXTS = {
  eyebrow: 'Publications / Nouvelle publication',
  title: 'Nouvelle publication',
  saveDraft: 'Enregistrer le brouillon',
  accountsTitle: 'Publier sur',
  contentLabel: 'Contenu',
  contentHint: 'Un seul texte, adapté à chaque réseau',
  previewTitle: 'Aperçu',
  previewMeta: 'Rendu indicatif',
  previewWhen: 'brouillon',
  previewEmpty: 'Sélectionnez au moins un compte pour voir l’aperçu.',
  previewActions: ['J’aime', 'Commenter', 'Partager'],
  tipLabel: 'CONSEIL',
  tip: 'Sur X, un texte long passe mieux découpé en fil. Utilisez « Modifier le fil » pour répartir le message en plusieurs parties.',
} as const;

/** Toasts of the saving of a draft, word for word from the SystemFeedback mockup. */
export const DRAFT_TOASTS = {
  saved: 'Brouillon enregistré',
  failed: 'Impossible d’enregistrer le brouillon.',
  retry: 'Réessayer',
} as const;

/** Label of the selected accounts, by how many there are (Main mockup, "Publier sur"). */
export const SELECTED_LABELS = {
  none: 'Aucun compte sélectionné',
  one: '1 compte sélectionné',
  many: 'comptes sélectionnés',
} as const;
