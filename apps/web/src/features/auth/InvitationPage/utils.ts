import { getRoleName } from '../../../utils/roles';
import { stripBlanks } from '../utils/rules';
import { INVITATION_TEXTS } from './constants';

/**
 * Writes the title of the page of an invitation, which names the workspace to join.
 *
 * @param workspaceName Name of the workspace, of any type.
 * @returns The title, "Rejoindre l’équipe" without a name.
 * @example formatInvitationTitle('Maison Lumen') // "Rejoindre Maison Lumen"
 */
export function formatInvitationTitle(workspaceName: unknown): string {
  const name = typeof workspaceName === 'string' ? stripBlanks(workspaceName) : '';
  return name === '' ? INVITATION_TEXTS.joinTeam : `${INVITATION_TEXTS.joinPrefix} ${name}`;
}

/** Parameters of {@link formatInvitationSubtitle}. */
export interface FormatInvitationSubtitleParams {
  /** Name of the admin who invites, or `null` once their account is gone. */
  invitedBy?: unknown;
  /** Role of the invitation, of any type. */
  role?: unknown;
}

/**
 * Writes the line under the title of the page of an invitation: who invites, and with which role.
 *
 * @param params The admin who invites and the role.
 * @returns The line, or `undefined` when neither is known.
 * @example formatInvitationSubtitle({ invitedBy: 'Camille Roux', role: 'editor' }) // "Camille Roux vous invite avec le rôle rédacteur."
 */
export function formatInvitationSubtitle({
  invitedBy,
  role,
}: FormatInvitationSubtitleParams): string | undefined {
  const inviter = typeof invitedBy === 'string' ? stripBlanks(invitedBy) : '';
  const roleName = getRoleName(role);
  const hasInviter = inviter !== '';
  const hasRole = roleName !== '';
  if (hasInviter && hasRole) {
    return `${inviter} ${INVITATION_TEXTS.invitesYouAs} ${roleName}.`;
  }
  if (hasInviter) {
    return `${inviter} ${INVITATION_TEXTS.invitesYou}`;
  }
  if (hasRole) {
    return `${INVITATION_TEXTS.yourRole} ${roleName}.`;
  }
  return undefined;
}
