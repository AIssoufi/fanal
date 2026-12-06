import type { SessionResponse } from '../../../api/types';
import { FIRST_DAY_OF_MONTH, FIRST_DAY_ORDINAL } from '../../../constants/dates';
import { APP_LOCALE } from '../../../constants/locale';
import { getRoleName, isRole } from '../../../utils/roles';
import { stripBlanks } from '../utils/rules';
import {
  INVITATION_TEXTS,
  ROLE_SUMMARIES,
  VALID_UNTIL_FORMAT,
  VALID_UNTIL_YEAR_FORMAT,
} from './constants';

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

/** Parameters of {@link getRoleSummary}. */
export interface GetRoleSummaryParams {
  /** Role of the invitation, of any type. */
  role?: unknown;
  /** Whether the posts of the member will go through a review, an editor's only. */
  requiresReview?: unknown;
}

/**
 * Tells what the role of an invitation allows, as the summary of the Invitation mockup does: an
 * editor whose posts go through a review learns that an admin reads them first.
 *
 * @param params The role and the review.
 * @returns The sentence, or `undefined` for an unknown role.
 * @example getRoleSummary({ role: 'editor', requiresReview: true })
 * // "Vous écrivez et programmez des publications. Un administrateur les relit avant leur envoi."
 */
export function getRoleSummary({ role, requiresReview }: GetRoleSummaryParams): string | undefined {
  if (!isRole(role)) {
    return undefined;
  }
  const isReviewedEditor = role === 'editor' && requiresReview === true;
  return isReviewedEditor ? ROLE_SUMMARIES.reviewedEditor : ROLE_SUMMARIES[role];
}

/** Parameters of {@link formatValidUntil} and {@link formatValidityLine}. */
export interface FormatValidUntilParams {
  /** End of the invitation, from the API, in UTC; possibly missing or malformed. */
  expiresAt?: unknown;
  /** Time of the display, in milliseconds since 1970, which tells the current year. */
  now: number;
  /** IANA time zone of the date; the one of the browser without it. */
  timeZone?: string;
}

/**
 * Writes the last day of the link of an invitation, as the Invitation mockup does, on the clock
 * of the browser: the visitor has no account, so no time zone of their own yet.
 *
 * @param params The end of the invitation, the time of the display and the time zone.
 * @returns « samedi 12 décembre », « mardi 1er décembre », with the year when it is not the
 *   current one, or `undefined` without a valid date or for an unknown time zone.
 * @example formatValidUntil({ expiresAt: '2026-12-12T08:00:00Z', now, timeZone: 'Europe/Paris' })
 * // "samedi 12 décembre"
 */
export function formatValidUntil({
  expiresAt,
  now,
  timeZone,
}: FormatValidUntilParams): string | undefined {
  const time = typeof expiresAt === 'string' ? Date.parse(expiresAt) : Number.NaN;
  const isDate = Number.isFinite(time) && Number.isFinite(now);
  if (!isDate) {
    return undefined;
  }
  try {
    const yearFormat = new Intl.DateTimeFormat(APP_LOCALE, { year: 'numeric', timeZone });
    const isSameYear = yearFormat.format(time) === yearFormat.format(now);
    const options = isSameYear ? VALID_UNTIL_FORMAT : VALID_UNTIL_YEAR_FORMAT;
    const parts = new Intl.DateTimeFormat(APP_LOCALE, { ...options, timeZone }).formatToParts(time);
    return parts
      .map(({ type, value }) =>
        type === 'day' && value === FIRST_DAY_OF_MONTH ? FIRST_DAY_ORDINAL : value,
      )
      .join('');
  } catch {
    return undefined;
  }
}

/**
 * Writes the line under the card of an invitation: until when the link works, then what to do
 * when the invitation is not for the visitor.
 *
 * @param params The end of the invitation, the time of the display and the time zone.
 * @returns « Ce lien reste valable jusqu’au samedi 12 décembre. Ce n’est pas vous ? Ignorez
 *   simplement cette invitation. », the second sentence alone without a valid date.
 */
export function formatValidityLine(params: FormatValidUntilParams): string {
  const lastDay = formatValidUntil(params);
  if (lastDay === undefined) {
    return INVITATION_TEXTS.notYou;
  }
  return `${INVITATION_TEXTS.validUntil} ${lastDay}. ${INVITATION_TEXTS.notYou}`;
}

/**
 * Tells what to do with an account that works in another workspace, as the Invitation mockup:
 * ask the admin who invites for another address.
 *
 * @param invitedBy Name of the admin who invites, of any type; `null` once their account is gone.
 * @returns The sentence, with the name of the admin when there is one.
 * @example formatElsewhereAdvice('Camille Roux')
 * // "Fanal ne permet qu’un espace par compte. Demandez à Camille Roux d’inviter une autre adresse."
 */
export function formatElsewhereAdvice(invitedBy: unknown): string {
  const inviter = typeof invitedBy === 'string' ? stripBlanks(invitedBy) : '';
  if (inviter === '') {
    return INVITATION_TEXTS.elsewhereWithoutName;
  }
  return `${INVITATION_TEXTS.elsewhereAsk} ${inviter} ${INVITATION_TEXTS.elsewhereEnd}`;
}

/** Title and message of the toast that welcomes a new member. */
export interface WelcomeToast {
  /** « Bienvenue dans Maison Lumen ». */
  title: string;
  /** « Vous avez rejoint l’espace avec le rôle rédacteur. ». */
  message: string;
}

/**
 * Writes the toast that welcomes a new member on the dashboard, from the session that the
 * acceptance opened, as the Invitation mockup does. It names the workspace, never the member.
 *
 * @param session Session of the new member, possibly partial.
 * @returns The title, with the name of the workspace, and the message, with the role. Without a
 *   workspace name: « Bienvenue » and « Vous avez rejoint l’équipe… »; without a role, the message
 *   stops after the workspace.
 * @example formatWelcomeToast(session)
 * // { title: 'Bienvenue dans Maison Lumen', message: 'Vous avez rejoint l’espace avec le rôle rédacteur.' }
 */
export function formatWelcomeToast(session: Partial<SessionResponse> | undefined): WelcomeToast {
  const workspaceName = stripBlanks(session?.workspace?.name ?? '');
  const hasWorkspaceName = workspaceName !== '';
  const title = hasWorkspaceName
    ? `${INVITATION_TEXTS.welcome} ${workspaceName}`
    : INVITATION_TEXTS.welcomeWithoutName;
  const where = hasWorkspaceName ? INVITATION_TEXTS.space : INVITATION_TEXTS.team;
  const roleName = getRoleName(session?.workspace?.role);
  const how = roleName === '' ? '' : ` ${INVITATION_TEXTS.withRole} ${roleName}`;
  return { title, message: `${INVITATION_TEXTS.joined} ${where}${how}.` };
}
