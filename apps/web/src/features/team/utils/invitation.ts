import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import type { InvitationRequest, Role } from '../../../api/types';
import { stripBlanks } from '../../auth/utils/rules';
import { INVITE_ISSUE_MESSAGES } from '../constants/texts';
import { isReviewedRole } from './labels';

/** Why an invitation did not leave, as the dialog tells it. */
export type InviteIssue = keyof typeof INVITE_ISSUE_MESSAGES;

/** Parameters of {@link toInvitationRequest}. */
export interface ToInvitationRequestParams {
  /** Address as typed. */
  email: string;
  /** Role picked. */
  role: Role;
  /** Whether the review box is ticked; it only counts for an editor. */
  requiresReview: boolean;
}

/**
 * Builds the body of `POST /invitations` from the dialog: the address without its surrounding
 * blanks, and the review for an editor only, whose box the dialog hides for the other roles.
 *
 * @param params The address, the role and the review box.
 * @returns The body.
 * @example toInvitationRequest({ email: ' lea@maisonlumen.fr ', role: 'viewer', requiresReview: true })
 * // { email: 'lea@maisonlumen.fr', role: 'viewer', requires_review: false }
 */
export function toInvitationRequest({
  email,
  role,
  requiresReview,
}: ToInvitationRequestParams): InvitationRequest {
  return {
    email: stripBlanks(email),
    role,
    requires_review: requiresReview && isReviewedRole(role),
  };
}

/**
 * Turns the refusal of an invitation into what the dialog tells: the conflicts of an address that
 * has an account, an address that the API refused, or a failure to try again.
 *
 * @param error What `inviteMember` threw.
 * @returns The issue to show.
 */
export function toInviteIssue(error: unknown): InviteIssue {
  if (!(error instanceof ApiError)) {
    return 'failed';
  }
  const code = getProblemCode(error);
  if (code === 'already-member') {
    return 'alreadyMember';
  }
  if (code === 'member-elsewhere') {
    return 'memberElsewhere';
  }
  const isEmailRefused = error.problem?.errors?.some(({ field }) => field === 'email') === true;
  return isEmailRefused ? 'invalidEmail' : 'failed';
}

/**
 * Gives the message that an issue shows under the address field: every issue but a failure,
 * which shows above the buttons.
 *
 * @param issue Issue of the invitation, or none.
 * @returns The message, or `undefined` when the address field has nothing to tell.
 * @example getEmailError('alreadyMember') // "Cette personne fait déjà partie de l’équipe."
 */
export function getEmailError(issue: InviteIssue | undefined): string | undefined {
  const isAboutEmail = issue !== undefined && issue !== 'failed';
  return isAboutEmail ? INVITE_ISSUE_MESSAGES[issue] : undefined;
}
