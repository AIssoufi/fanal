import type { ExpiredSession } from '../../api/session/types';
import { PROFILE_LABEL } from './constants';
import type { NavigationItem, SessionSummary } from './types';

/**
 * Tells whether a value is a count to show: a whole number, zero or more.
 *
 * @param count Any value, such as a field of an API response.
 * @returns `true` for 0, 1, 2…
 */
export function isCount(count: unknown): count is number {
  return Number.isInteger(count) && (count as number) >= 0;
}

/**
 * Tells whether a value is a name to show.
 *
 * @param name Any value, such as a field of the session.
 * @returns `true` for a text that is not blank.
 */
export function isName(name: unknown): name is string {
  return typeof name === 'string' && name.trim() !== '';
}

/**
 * Writes the number of connected accounts under the workspace name. French puts 0 and 1 in the
 * singular.
 *
 * @param count Number of connected accounts.
 * @returns "5 comptes connectés", "1 compte connecté", or `undefined` for a value that is not a
 *   count.
 */
export function formatConnectedAccounts(count: unknown): string | undefined {
  if (!isCount(count)) {
    return undefined;
  }
  const isPlural = count > 1;
  return isPlural ? `${String(count)} comptes connectés` : `${String(count)} compte connecté`;
}

/**
 * Writes the accessible name of the link to the profile, which shows only the user's initials on
 * a tablet.
 *
 * @param userName Full name of the signed-in user.
 * @returns "Mon profil, Camille Roux", or "Mon profil" without a name.
 */
export function getProfileLabel(userName: unknown): string {
  return isName(userName) ? `${PROFILE_LABEL}, ${userName.trim()}` : PROFILE_LABEL;
}

/**
 * Writes the accessible name of the link to the profile in the workspace card of the sidebar.
 * The card shows the user's name above "Mon profil": the accessible name follows that order, so
 * that it holds the visible text (WCAG 2.5.3, label in name), unlike the "Mon profil, Camille
 * Roux" of the Sidebar mockup.
 *
 * @param userName Full name of the signed-in user.
 * @returns "Camille Roux, Mon profil", or "Mon profil" without a name.
 */
export function getProfileCardLabel(userName: unknown): string {
  return isName(userName) ? `${userName.trim()}, ${PROFILE_LABEL}` : PROFILE_LABEL;
}

/** Part of a session that the navigation shows: its user and its workspace. */
export type SessionOwners = Pick<ExpiredSession, 'user' | 'workspace'>;

/**
 * Picks what the navigation shows of a session: the name of the user and of the workspace, and the
 * role of the user. The
 * session of the API holds no counts yet: drafts come with ticket T09, accounts with T17.
 *
 * @param session Session of the signed-in user, or the expired one, or nothing.
 * @returns The names to show, or `undefined` without a session.
 * @example
 * toSessionSummary(session);
 * // { userName: 'Camille Roux', workspaceName: 'Maison Lumen', role: 'admin' }
 */
export function toSessionSummary(
  session: SessionOwners | null | undefined,
): SessionSummary | undefined {
  if (!session) {
    return undefined;
  }
  return {
    userName: session.user.name,
    workspaceName: session.workspace.name,
    role: session.workspace.role,
  };
}

/** Parameters of {@link keepAllowedItems}. */
export interface KeepAllowedItemsParams<Item extends NavigationItem> {
  /** Entries of a navigation, in their order. */
  items: readonly Item[];
  /** What the navigation knows of the user; nothing before the session. */
  session?: SessionSummary;
}

/**
 * Gives the entries of a navigation that the user has: every entry, but those of the admins for
 * a user who does not approve posts or whose role is not known yet.
 *
 * @returns The entries, in their order.
 * @example keepAllowedItems({ items: RAIL_ITEMS, session: { canReviewPosts: true } })
 */
export function keepAllowedItems<Item extends NavigationItem>({
  items,
  session,
}: KeepAllowedItemsParams<Item>): readonly Item[] {
  const canReviewPosts = session?.canReviewPosts === true;
  return items.filter((item) => canReviewPosts || item.isForReviewers !== true);
}
