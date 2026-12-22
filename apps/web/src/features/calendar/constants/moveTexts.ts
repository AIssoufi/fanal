/** Space that keeps a date, a time or a quoted title on one line. */
export const NO_BREAK_SPACE = '\u00a0';

/**
 * Texts of « Déplacer », word for word from `texts.md` of the design package of 22 December 2026
 * (`docs/maquettes/2026-12-22-calendar-drag-and-drop`).
 */
export const MOVE_TEXTS = {
  move: 'Déplacer',
  title: 'Déplacer la publication',
  /** Name of a post without a title, in the description. */
  untitled: 'Cette publication',
  /** « « Portrait de verrier » est prévue le jeudi 3 décembre à 12 h 00. » */
  plannedOn: 'est prévue le',
  at: 'à',
  /** « Cette publication se répète chaque jour. Les suivantes partiront à partir du … » */
  daily: 'Cette publication se répète chaque jour. Les suivantes partiront à partir du',
  dailyAt: ', à',
  cancel: 'Annuler',
  moving: 'Déplacement…',
  retry: 'Réessayer',
  failed: 'Impossible de déplacer la publication. Vérifiez votre connexion, puis réessayez.',
  /** In the detail of an approved post, in place of « Déplacer ». */
  reviewRequired:
    'Une publication déjà validée ne se déplace pas. Annulez sa programmation pour changer la date, puis soumettez-la de nouveau.',
} as const;

/** Toasts of a move, from the same file, completed by the decision of the designer on issue 218. */
export const MOVE_TOASTS = {
  moved: 'Publication déplacée au',
  movedDaily: 'Publication quotidienne déplacée au',
  stillToReview: 'Elle reste à valider.',
  nextOnes: 'Les suivantes partiront chaque jour à cette heure.',
  undo: 'Annuler',
  undone: `Déplacement annulé${NO_BREAK_SPACE}: la publication est de nouveau prévue le`,
  undoTooLate: `Impossible d’annuler${NO_BREAK_SPACE}: l’ancienne date est passée.`,
  failed: 'Impossible de déplacer la publication.',
  retry: 'Réessayer',
  changed: `Cette publication a changé entre-temps${NO_BREAK_SPACE}: votre déplacement n’a pas été enregistré.`,
  /** In place of `changed`, when « Annuler » is what the change stopped: the move was saved. */
  undoChanged: `Cette publication a changé entre-temps${NO_BREAK_SPACE}: l’annulation n’a pas été enregistrée.`,
  failedPost: `Cette publication est en échec${NO_BREAK_SPACE}: sa date n’a pas changé. Ouvrez-la pour la réessayer ou la modifier.`,
  roleNotAllowed: `Vous avez désormais un accès en lecture${NO_BREAK_SPACE}: la date n’a pas changé. Demandez l’accès rédacteur à un administrateur.`,
  alreadySent: `Trop tard pour déplacer${NO_BREAK_SPACE}: la publication est en cours d’envoi ou déjà partie.`,
  close: 'Fermer',
} as const;

/** Group of the toasts of a move: a new one takes the place of the one before. */
export const MOVE_TOAST_GROUP = 'move';
