import { getRoleName, isRole } from '../../../utils/roles';
import { stripBlanks } from '../../auth/utils/rules';
import { REVIEWED_ROLES } from '../constants/roles';
import { INVITE_TEXTS, WORKSPACE_LABEL_PREFIX } from '../constants/texts';
import type { ReviewCell } from '../types';

/**
 * Writes the line that names the workspace, above the title of the Accounts page and of the
 * invitation dialog.
 *
 * @param workspaceName Name of the workspace of the session, of any type.
 * @returns The line, or `undefined` without a name.
 * @example formatWorkspaceLabel('Maison Lumen') // "Espace de travail Maison Lumen"
 */
export function formatWorkspaceLabel(workspaceName: unknown): string | undefined {
  const isNamed = typeof workspaceName === 'string' && stripBlanks(workspaceName) !== '';
  return isNamed ? `${WORKSPACE_LABEL_PREFIX} ${stripBlanks(workspaceName)}` : undefined;
}

/**
 * Writes the title of the sent step of the invitation dialog.
 *
 * @param email Address invited, as the API answered it.
 * @returns The title.
 * @example formatSentTitle('lea@maisonlumen.fr') // "Invitation envoyée à lea@maisonlumen.fr"
 */
export function formatSentTitle(email: string): string {
  return `${INVITE_TEXTS.sentToPrefix} ${email}`;
}

/**
 * Writes the text of the sent step of the invitation dialog: the role, in lowercase as in the
 * mockup, then how long the link lasts.
 *
 * @param role Role of the invitation, as the API answered it.
 * @returns The text.
 * @example formatSentDetails('editor') // "Rôle rédacteur. Le lien d’invitation reste…"
 */
export function formatSentDetails(role: unknown): string {
  const label = getRoleName(role);
  const start = label === '' ? '' : `Rôle ${label}. `;
  return `${start}${INVITE_TEXTS.sentDetails}`;
}

/**
 * Tells whether the posts of a role may go through a review: an editor's only.
 *
 * @param role Role of a member or of an invitation.
 * @returns Whether the review applies.
 */
export function isReviewedRole(role: unknown): boolean {
  return isRole(role) && REVIEWED_ROLES.has(role);
}

/** Parameters of {@link getReviewCell}. */
export interface GetReviewCellParams {
  /** Role of the member. */
  role: unknown;
  /** Whether the posts of the member go through a review. */
  requiresReview: unknown;
  /** Whether the signed-in user may change the team: an admin. */
  canManage: boolean;
}

/**
 * Picks what the review cell of a member shows, as in the TeamRoles mockup: an admin may tick the
 * review of an editor; the others read it; an admin publishes without review; a viewer reads the
 * posts without creating any. An unknown role leaves the cell empty.
 *
 * @param params The member and whether the user may change it.
 * @returns `toggle` for the box, `required`, `free` or `reader` for the text, `none` for nothing.
 * @example getReviewCell({ role: 'admin', requiresReview: false, canManage: true }) // "free"
 */
export function getReviewCell({
  role,
  requiresReview,
  canManage,
}: GetReviewCellParams): ReviewCell {
  if (role === 'admin') {
    return 'free';
  }
  if (role === 'viewer') {
    return 'reader';
  }
  if (!isReviewedRole(role)) {
    return 'none';
  }
  if (canManage) {
    return 'toggle';
  }
  return requiresReview === true ? 'required' : 'free';
}
