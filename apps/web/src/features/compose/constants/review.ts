import { MODE_OPTIONS } from './texts';

/**
 * Modes of "Programmation" for an editor whose posts go through a review: "Publier maintenant"
 * goes, since the API refuses it, and "Programmer" submits the post to the admins.
 */
export const REVIEWED_MODE_OPTIONS = MODE_OPTIONS.filter(({ value }) => value !== 'now');

/**
 * Texts of the submission of a post to the admins (T16), validated in `docs/maquettes/textes.md`
 * (ScreenTexts mockup), but « un administrateur », not in it (à valider par Adam).
 */
export const REVIEW_TEXTS = {
  /** Primary button of "Programmer" for an editor whose posts go through a review. */
  submit: 'Soumettre pour validation',
  /** Under that button (`docs/maquettes/decisions-6-decembre.md`, « Validation »). */
  submitNote: 'Un administrateur relira cette publication avant son envoi.',
  /** Title of the banner of a request of changes, before the name of the admin. */
  changesRequestedBy: 'Modifications demandées par',
  /** Who asks for changes, when the admin deleted their account. */
  someAdmin: 'un administrateur',
} as const;

/** Texts of the dialog that follows a submission, absent from the mockups (à valider par Adam). */
export const SUBMITTED_TEXTS = {
  title: 'Publication soumise',
  subtitle: 'Un administrateur la relira. Une fois validée, elle partira à l’heure prévue.',
  notice: 'Vous recevrez un e-mail dès sa décision.',
  calendar: 'Voir dans le calendrier',
  newPost: 'Nouvelle publication',
} as const;
