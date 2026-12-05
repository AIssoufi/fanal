import type { PostEventKind } from '../../../api/types';

/**
 * Texts of the Review screen, from the Review mockup. Those absent from it, to be validated by
 * Adam: the fallbacks without the name of the member who submitted (« l’auteur », « Un ancien
 * membre »), « aujourd’hui », the dates of another year, « Retour à la validation » and the
 * messages of a decision that fails.
 */
export const REVIEW_TEXTS = {
  back: 'Tableau de bord',
  submittedBy: 'Soumise par',
  submitted: 'Soumise',
  planned: 'prévue',
  preview: 'Voir l’aperçu par réseau',
  backToReview: 'Retour à la validation',
  decision: 'Votre décision',
  commentFor: 'Commentaire pour',
  commentPlaceholder: 'Facultatif pour valider, nécessaire pour demander des modifications',
  explainTo: 'Expliquez à',
  whatToChange: 'ce qu’il faut changer.',
  approve: 'Valider et programmer',
  requestChanges: 'Demander des modifications',
  approvedTitle: 'Publication validée',
  goesOut: 'Elle partira',
  goesOutAtPlannedTime: 'Elle partira à l’heure prévue.',
  isWarned: 'est prévenu.',
  changesTitle: 'Modifications demandées',
  receivesComment: 'reçoit votre commentaire.',
  backToDrafts: 'La publication revient dans ses brouillons jusqu’à sa nouvelle soumission.',
  backToDashboard: 'Retour au tableau de bord',
  history: 'Historique',
  author: 'l’auteur',
  formerMember: 'Un ancien membre',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
  alreadyDecided: 'Cette publication a déjà reçu une décision.',
  pastDate: 'Sa date prévue est passée : demandez des modifications pour la replanifier.',
  notReady: 'Cette publication ne peut pas partir telle quelle : demandez des modifications.',
} as const;

/**
 * Texts of « Annuler ma décision », from the ReviewUndo mockup. Absent from it, to be validated by
 * Adam: `changed`, from the criteria of the ticket, for a post that changed without the name of
 * the member who took it back.
 */
export const CANCEL_TEXTS = {
  cancel: 'Annuler ma décision',
  cancelling: 'Annulation…',
  cancelled: 'Décision annulée : la publication est de nouveau à valider.',
  failed: 'Impossible d’annuler la décision. Réessayez dans un instant.',
  tooLate: 'Trop tard pour annuler',
  sent: 'La publication est partie',
  takenBack: 'a déjà repris la publication.',
  changed: 'La publication a changé depuis votre décision.',
  final: 'Votre décision ne peut plus être annulée.',
  viewPost: 'Voir la publication',
} as const;

/**
 * Texts of the posts to review, from the « À valider » card of the Dashboard mockup, and its
 * « Publications à valider » from the MobileMenu mockup. Absent from them, to be validated by
 * Adam: « Publication validée », from the Review mockup, in the toast that follows « Valider ».
 */
export const PENDING_TEXTS = {
  approve: 'Valider',
  review: 'Relire',
  empty: 'Tout est validé. Rien en attente.',
  none: 'Aucune',
  post: 'publication',
  posts: 'publications',
  on: 'sur',
  accounts: 'comptes',
  approved: 'Publication validée',
} as const;

/** What each event of the history says after the name of its member, from the Review mockup. */
export const EVENT_TEXTS: Readonly<Record<PostEventKind, string>> = {
  created: 'a créé le brouillon',
  submitted: 'a soumis la publication',
  approved: 'a validé',
  changes_requested: 'a demandé des modifications',
};

/** Words of the dates of the screen: « hier à 17 h 42 », « lundi 30 nov. », « à l’instant ». */
export const REVIEW_DATE_TEXTS = {
  today: 'aujourd’hui',
  yesterday: 'hier',
  on: 'le',
  at: 'à',
  justNow: 'à l’instant',
} as const;
