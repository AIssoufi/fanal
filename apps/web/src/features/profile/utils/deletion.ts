import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { DeletionPreviewResponse } from '../../../api/types';
import type { AccountDeletionOutcome } from '../../../router/types';
import { AUTH_MESSAGES } from '../../auth/constants/messages';
import { AUTH_PROBLEM_CODES, TOO_MANY_REQUESTS_STATUS } from '../../auth/constants/problems';
import { formatRetryWait, getSubmitErrors } from '../../auth/utils/errors';
import { getGoogleStartError } from '../../auth/utils/google';
import {
  DELETION_API_FIELDS,
  DELETION_LINES,
  DELETION_PROBLEM_CODES,
  DELETION_REFUSALS,
} from '../constants/deletion';
import type { DeletionRefusal, DeletionSummary } from '../types';

/** Parameters of {@link getDeletionSummary}. */
export interface GetDeletionSummaryParams {
  /** Name of the workspace of the user. */
  workspaceName: string;
  /** Members of the workspace besides the user; none deletes the workspace too. */
  otherMembers: number;
  /** Whether the account has a password, or signs in with Google alone. */
  hasPassword: boolean;
}

/**
 * Lists what the deletion of an account removes and leaves, as the confirmation tells it before
 * the proof: the posts stay in a workspace that keeps other members, under « Un ancien membre »,
 * and go with a workspace that nobody else belongs to.
 *
 * @param params The workspace, its other members and whether the account has a password.
 * @returns The lines of the two lists; nothing stays for a user alone who has a password.
 * @example getDeletionSummary({ workspaceName: 'Atelier Morel', otherMembers: 0, hasPassword: true })
 */
export function getDeletionSummary({
  workspaceName,
  otherMembers,
  hasPassword,
}: GetDeletionSummaryParams): DeletionSummary {
  const identity = hasPassword ? DELETION_LINES.identityWithPassword : DELETION_LINES.identity;
  const googleAccount = hasPassword ? [] : [DELETION_LINES.googleAccount];
  const isAlone = otherMembers <= 0;
  if (isAlone) {
    return {
      deleted: [
        identity,
        DELETION_LINES.sessions,
        `L’espace ${workspaceName}, dont personne d’autre ne fait partie\u00a0: ses publications, ses médias et ses comptes connectés`,
        DELETION_LINES.scheduledPostsStop,
      ],
      kept: googleAccount,
    };
  }
  return {
    deleted: [identity, DELETION_LINES.sessions, `Votre place dans l’équipe de ${workspaceName}`],
    kept: [
      `Vos publications, vos brouillons et vos commentaires, dans l’espace ${workspaceName}, sous le nom «\u00a0Un ancien membre\u00a0»`,
      DELETION_LINES.scheduledPostsLeave,
      ...googleAccount,
    ],
  };
}

/** Parameters of {@link getOnlyAdminLines}. */
export interface GetOnlyAdminLinesParams {
  /** Name of the workspace that the user is alone to administer. */
  workspaceName: string;
  /** Members of the workspace besides the user, one at least. */
  otherMembers: number;
}

/**
 * Tells the only admin of a workspace that has other members to name another admin first, in the
 * two paragraphs of the dialog that replaces the confirmation.
 *
 * @param params The workspace and its other members.
 * @returns The two paragraphs, in the singular for one other member.
 * @example getOnlyAdminLines({ workspaceName: 'Maison Lumen', otherMembers: 2 })
 */
export function getOnlyAdminLines({
  workspaceName,
  otherMembers,
}: GetOnlyAdminLinesParams): string[] {
  const isOnePerson = otherMembers <= 1;
  const others = isOnePerson
    ? 'une autre personne en fait partie'
    : `${String(otherMembers)} autres personnes en font partie`;
  const nextAdmin = isOnePerson ? 'à cette personne' : 'à l’une d’elles';
  return [
    `Vous êtes la seule personne à administrer l’espace ${workspaceName}, et ${others}.`,
    `Dans Comptes et équipe, donnez le rôle «\u00a0Administrateur\u00a0» ${nextAdmin}, puis revenez supprimer votre compte. Rien n’est supprimé.`,
  ];
}

/**
 * Tells an account without a password how to confirm the deletion, with the address of its
 * Google account.
 *
 * @param email Address of the account.
 * @returns The sentence above « Continuer avec Google ».
 * @example formatPasswordlessProof('jade.morel@example.com')
 */
export function formatPasswordlessProof(email: string): string {
  return `Votre compte n’a pas de mot de passe. Confirmez avec votre compte Google ${email}\u00a0: vous reviendrez ici pour la dernière étape.`;
}

/** Parameters of {@link getProofOutcomeRefusal}. */
export interface GetProofOutcomeRefusalParams {
  /** Outcome of the proof with Google, from the address of the profile. */
  outcome: AccountDeletionOutcome | undefined;
  /** Address of the account, whose Google account the user has to choose. */
  email: string;
}

/**
 * Tells why a proof with Google did not confirm the user, once back on the profile. The other
 * Google account is never named.
 *
 * @param params The outcome and the address of the account.
 * @returns The refusal, or `undefined` without an outcome or once the identity is confirmed.
 * @example getProofOutcomeRefusal({ outcome: 'refus', email: 'jade.morel@example.com' })
 */
export function getProofOutcomeRefusal({
  outcome,
  email,
}: GetProofOutcomeRefusalParams): DeletionRefusal | undefined {
  switch (outcome) {
    case 'refus':
      return DELETION_REFUSALS.googleCancelled;
    case 'expire':
      return DELETION_REFUSALS.googleTooLong;
    case 'autre-compte':
      return {
        message: `Ce n’est pas le compte Google de votre compte Fanal. Rien n’est supprimé. Choisissez ${email}.`,
        tone: 'danger',
        place: 'google',
      };
    case 'erreur':
      return DELETION_REFUSALS.googleFailed;
    case 'indisponible':
      return DELETION_REFUSALS.googleUnavailable;
    default:
      return undefined;
  }
}

/**
 * Tells why a proof with Google did not start, with the rule of the sign-in page.
 *
 * @param error Error of `startGoogleDeletionProof`, of any kind.
 * @returns The refusal: a sign-in with Google that is not available, no answer from the API or a
 *   failure of the API (5xx), or any other refusal.
 */
export function getProofStartRefusal(error: unknown): DeletionRefusal {
  switch (getGoogleStartError(error)) {
    case 'indisponible':
      return DELETION_REFUSALS.googleUnavailable;
    case 'unreachable':
      return { ...DELETION_REFUSALS.noAnswer, place: 'google' };
    default:
      return DELETION_REFUSALS.googleFailed;
  }
}

/** Parameters of {@link getDeletionRefusal}. */
export interface GetDeletionRefusalParams {
  /** Error of `deleteAccount`, of any kind. */
  error: unknown;
  /**
   * Whether the dialog showed « Identité confirmée »: a proof that the API no longer finds then
   * expired, rather than being still to make.
   */
  wasConfirmed: boolean;
}

/**
 * Turns the error of a deletion into the refusal to show, from the section 4 of the decision on
 * #263. The refusal of the last admin has a dialog of its own: {@link isLastAdminRefusal}.
 *
 * @param params The error, and whether the identity was confirmed with Google.
 * @returns The refusal: its text, its tone and its place.
 */
export function getDeletionRefusal({
  error,
  wasConfirmed,
}: GetDeletionRefusalParams): DeletionRefusal {
  if (!(error instanceof ApiError)) {
    return DELETION_REFUSALS.noAnswer;
  }
  if (error.status === TOO_MANY_REQUESTS_STATUS) {
    return {
      message: `${AUTH_MESSAGES.tooManyAttempts} Rien n’est supprimé. ${formatRetryWait(error.retryAfterSeconds)}`,
      tone: 'danger',
      place: 'form',
    };
  }
  switch (getProblemCode(error)) {
    case DELETION_PROBLEM_CODES.googleProofExpired:
      return DELETION_REFUSALS.googleProofExpired;
    case DELETION_PROBLEM_CODES.googleProofMissing:
      return wasConfirmed
        ? DELETION_REFUSALS.googleProofExpired
        : DELETION_REFUSALS.googleProofMissing;
    case AUTH_PROBLEM_CODES.invalidRequest: {
      const errors = getSubmitErrors({ error, apiFields: DELETION_API_FIELDS, problemErrors: {} });
      const passwordError = errors.find(({ field }) => field === 'password');
      return passwordError
        ? { message: passwordError.message, tone: 'danger', place: 'password' }
        : DELETION_REFUSALS.serverFailed;
    }
    default:
      return DELETION_REFUSALS.serverFailed;
  }
}

/**
 * Tells whether the API refused a deletion because the user became the only admin of a workspace
 * that has other members, since the dialog opened.
 *
 * @param error Error of `deleteAccount`, of any kind.
 * @returns Whether it is a 409 `last-admin`.
 */
export function isLastAdminRefusal(error: unknown): boolean {
  return error instanceof ApiError && getProblemCode(error) === DELETION_PROBLEM_CODES.lastAdmin;
}

/** Parameters of {@link toOnlyAdminPreview}. */
export interface ToOnlyAdminPreviewParams {
  /** Workspace read when the dialog opened. */
  preview: DeletionPreviewResponse;
  /** Workspace read again after the refusal, or `undefined` when that read failed. */
  latest?: DeletionPreviewResponse;
}

/**
 * Gives the workspace that the dialog of the only admin shows once the API refused the deletion
 * at the last moment: the numbers read again when there are some, with one other member at least,
 * as the refusal tells.
 *
 * @param params The workspace as it was and as it was read again.
 * @returns The workspace, its user being the only admin.
 */
export function toOnlyAdminPreview({
  preview,
  latest = preview,
}: ToOnlyAdminPreviewParams): DeletionPreviewResponse {
  return { ...latest, other_members: Math.max(1, latest.other_members), is_only_admin: true };
}
