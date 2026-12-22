/**
 * Texts of the Drafts screen, word for word from the Drafts and DeleteDraft mockups. The texts
 * marked "not in the mockups" are to be validated by Adam.
 */
export const DRAFTS_TEXTS = {
  eyebrow: 'Publications',
  newPost: 'Nouvelle publication',
  searchLabel: 'Rechercher un brouillon',
  searchPlaceholder: 'Titre ou texte',
  /** Not in the mockups: accessible name of the group of the orders, read by screen readers. */
  sortLabel: 'Trier les brouillons',
  sortUpdated: 'Modifiés récemment',
  sortScheduled: 'Par date prévue',
  noDraft: 'Aucun brouillon',
  oneDraft: '1 brouillon',
  noMatch: 'Aucun brouillon ne correspond. Essayez un autre mot ou créez une nouvelle publication.',
  plannedLabel: 'Date prévue',
  noDate: 'Sans date',
  resume: 'Reprendre',
  delete: 'Supprimer',
  /** Not in the mockups: name of a draft that has no title yet. */
  untitled: 'Sans titre',
  keepDraft: 'Garder le brouillon',
  deleteDescription:
    'Le texte et les médias de ce brouillon seront supprimés pour toute l’équipe. Cette action ne peut pas être annulée.',
  /** Not in the mockups: title of the confirmation for a draft without title. */
  deleteUntitledTitle: 'Supprimer ce brouillon\u00a0?',
  /** Not in the mockups: the short message once the draft is deleted, asked by T09. */
  deleted: 'Brouillon supprimé.',
  /** Not in the mockups: a draft that left the drafts while the page was open. */
  notEditable:
    'Ce brouillon ne peut plus être supprimé\u00a0: il a été envoyé en validation ou programmé.',
  serverUnreachable: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
} as const;
