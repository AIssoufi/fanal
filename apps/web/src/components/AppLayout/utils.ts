import { PROFILE_LABEL } from './constants';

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
