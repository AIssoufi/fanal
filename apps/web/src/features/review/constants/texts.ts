import type { PostEventKind } from '../../../api/types';

/**
 * Texts of the Review screen, from the Review mockup, and those validated in
 * `docs/maquettes/textes.md`. Those absent from both, to be validated by Adam: the dates of another
 * year and the messages of a decision that fails but those of a decision taken or a past date.
 * The decision of issue 263 gives `comment` and `backToTeamDrafts`; `explain`, `noEmail` and
 * `pastDateWithoutAuthor` follow it until the designer answers.
 */
export const REVIEW_TEXTS = {
  back: 'Tableau de bord',
  submittedBy: 'Soumise par',
  planned: 'prévue',
  preview: 'Voir l’aperçu par réseau',
  backToReview: 'Retour aux publications à valider',
  decision: 'Votre décision',
  commentFor: 'Commentaire pour',
  /** Label of the comment, and its help, on the post of a member who deleted their account. */
  comment: 'Commentaire',
  backToTeamDrafts:
    'La publication revient dans les brouillons de l’espace. Personne ne reçoit d’e-mail.',
  commentPlaceholder: 'Facultatif pour valider, nécessaire pour demander des modifications',
  explainTo: 'Expliquez à',
  whatToChange: 'ce qu’il faut changer.',
  explain: 'Expliquez ce qu’il faut changer.',
  approve: 'Valider et programmer',
  requestChanges: 'Demander des modifications',
  approvedTitle: 'Publication validée',
  goesOut: 'Elle partira',
  goesOutAtPlannedTime: 'Elle partira à l’heure prévue.',
  /** « Un e-mail prévient Hugo. », decision 1.9 of `docs/maquettes/decisions-6-decembre.md`. */
  emailWarns: 'Un e-mail prévient',
  noEmail: 'Personne ne reçoit d’e-mail.',
  changesTitle: 'Modifications demandées',
  receivesComment: 'reçoit votre commentaire.',
  backToDrafts: 'La publication revient dans ses brouillons jusqu’à sa nouvelle soumission.',
  backToDashboard: 'Retour au tableau de bord',
  history: 'Historique',
  failed: 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
  retry: 'Réessayer',
  alreadyDecided: 'Cette publication a déjà reçu une décision. Rechargez la page pour la voir.',
  /** « Sa date prévue est passée. Demandez des modifications pour que Hugo Martin choisisse… ». */
  pastDateStart: 'Sa date prévue est passée. Demandez des modifications pour que',
  pastDateEnd: 'choisisse une nouvelle date.',
  pastDateWithoutAuthor:
    'Sa date prévue est passée. Demandez des modifications pour choisir une nouvelle date.',
  notReady: 'Cette publication ne peut pas partir telle quelle\u00a0: demandez des modifications.',
} as const;

/**
 * Texts of « Annuler ma décision », from the ReviewUndo mockup. Absent from it, to be validated by
 * Adam: `changed`, from the criteria of the ticket, for a post that changed without the name of
 * the member who took it back.
 */
export const CANCEL_TEXTS = {
  cancel: 'Annuler ma décision',
  cancelling: 'Annulation…',
  cancelled: 'Décision annulée\u00a0: la publication est de nouveau à valider.',
  failed: 'Impossible d’annuler la décision. Réessayez dans un instant.',
  tooLate: 'Trop tard pour annuler',
  pastDate: 'La date prévue de la publication est passée.',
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
