import { AUTH_MESSAGES } from '../../auth/constants/messages';
import type { ApiFieldMessages } from '../../auth/types';
import type { AccountDeletionFormValues, DeletionPasswordIssue, DeletionRefusal } from '../types';

/**
 * Texts of the deletion of an account, word for word from the decision of the designer on #263
 * and the DeleteAccount mockup.
 */
export const DELETION_TEXTS = {
  /** Title of the last card of the profile. */
  cardTitle: 'Supprimer mon compte',
  /** Sentence of the card. */
  cardText:
    'Votre nom et votre adresse e-mail sont supprimés définitivement. Vous verrez d’abord ce qui est supprimé et ce qui reste.',
  /** Button of the card, which opens the dialog. */
  open: 'Supprimer mon compte',
  /** Sentence of the card of the shared demo account, which has no button. */
  demoLocked:
    'Compte de démonstration partagé\u00a0: il ne se supprime pas et revient à zéro chaque nuit.',
  /** Title of the confirmation. */
  title: 'Supprimer votre compte\u00a0?',
  /** Sentence under the title of the confirmation. */
  description: 'La suppression est définitive. Votre compte ne pourra pas être récupéré.',
  /** Heading of the list of what the deletion removes. */
  deletedTitle: 'Ce qui est supprimé',
  /** Heading of the list of what the deletion leaves. */
  keptTitle: 'Ce qui reste',
  /** Heading of the proof. */
  proofTitle: 'Confirmez que c’est vous',
  /** Between the password and Google, hidden from screen readers. */
  separator: 'ou',
  /** Marks the Google account that confirmed the identity, back from Google. */
  confirmed: 'Identité confirmée',
  /** Closes the dialog without a change. */
  keep: 'Garder mon compte',
  /** Deletes the account. */
  confirm: 'Supprimer définitivement',
  /** Label of the button that deletes, while the deletion is on its way. */
  deleting: 'Suppression…',
  /** Title of the dialog of the only admin of a workspace with other members. */
  onlyAdminTitle: 'Nommez d’abord un autre administrateur',
  /** Link of that dialog to « Comptes et équipe ». */
  openTeam: 'Ouvrir Comptes et équipe',
} as const;

/** Lines of the lists of the confirmation that name neither the workspace nor a number. */
export const DELETION_LINES = {
  /** What identifies the user, for an account with a password. */
  identityWithPassword: 'Votre nom, votre adresse e-mail et votre mot de passe',
  /** What identifies the user, for an account without a password. */
  identity: 'Votre nom et votre adresse e-mail',
  /** Sessions of the user. */
  sessions: 'Vos sessions ouvertes, sur tous vos appareils',
  /** Scheduled posts of a workspace that keeps other members. */
  scheduledPostsLeave: 'Vos publications programmées, qui partent à la date prévue',
  /** Scheduled posts of a workspace that goes with the account. */
  scheduledPostsStop: 'Ses publications programmées, qui ne partiront pas',
  /** Google account of a user without a password. */
  googleAccount: 'Votre compte Google, que Fanal ne modifie pas',
} as const;

/** Message of the password field of the confirmation for each rule or refusal. */
export const DELETION_PASSWORD_ISSUE_MESSAGES: Readonly<Record<DeletionPasswordIssue, string>> = {
  string_too_short: AUTH_MESSAGES.passwordMissing,
  string_too_long: AUTH_MESSAGES.passwordTooLong,
  wrong_password: 'Mot de passe incorrect. Rien n’est supprimé.',
};

/** Field of the body of `POST /me/deletion` that a 422 of the API may name. */
export const DELETION_API_FIELDS: Readonly<
  Record<string, ApiFieldMessages<keyof AccountDeletionFormValues>>
> = {
  password: {
    field: 'password',
    messages: DELETION_PASSWORD_ISSUE_MESSAGES,
    fallback: DELETION_PASSWORD_ISSUE_MESSAGES.wrong_password,
  },
};

/** Values of the confirmation when it opens. */
export const DELETION_DEFAULT_VALUES: AccountDeletionFormValues = { password: '' };

/** Codes of the problems that only the deletion of an account meets. */
export const DELETION_PROBLEM_CODES = {
  googleProofMissing: 'google-proof-missing',
  googleProofExpired: 'google-proof-expired',
  lastAdmin: 'last-admin',
} as const;

/** Refusals of the deletion whose text never changes, from the section 4 of the decision. */
export const DELETION_REFUSALS = {
  /** The user left the page of Google. */
  googleCancelled: {
    message: 'Connexion avec Google annulée. Rien n’est supprimé.',
    tone: 'neutral',
    place: 'google',
  },
  /** The user took too long on the page of Google. */
  googleTooLong: {
    message: 'La connexion avec Google a pris trop de temps. Rien n’est supprimé. Réessayez.',
    tone: 'danger',
    place: 'google',
  },
  /** The proof failed for another reason, such as an answer of Google that the API refuses. */
  googleFailed: {
    message: 'La connexion avec Google a échoué. Rien n’est supprimé. Réessayez.',
    tone: 'danger',
    place: 'google',
  },
  /** The API has no client of Google: trying again changes nothing, so the text does not say it. */
  googleUnavailable: {
    message: 'La connexion avec Google n’est pas disponible pour le moment. Rien n’est supprimé.',
    tone: 'danger',
    place: 'google',
  },
  /** « Supprimer définitivement » before any proof, for an account without a password. */
  googleProofMissing: {
    message: 'Confirmez d’abord avec Google. Rien n’est supprimé.',
    tone: 'danger',
    place: 'google',
    isInline: true,
  },
  /** The proof with Google is older than five minutes, or served already. */
  googleProofExpired: {
    message: 'La confirmation avec Google a expiré. Rien n’est supprimé. Confirmez à nouveau.',
    tone: 'danger',
    place: 'google',
  },
  /** The API failed. */
  serverFailed: {
    message: 'La suppression a échoué. Rien n’est supprimé. Réessayez dans quelques instants.',
    tone: 'danger',
    place: 'form',
  },
  /** No answer came back: the account may be deleted, so the text does not say that it is not. */
  noAnswer: {
    message: 'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    tone: 'danger',
    place: 'form',
  },
} as const satisfies Readonly<Record<string, DeletionRefusal>>;
