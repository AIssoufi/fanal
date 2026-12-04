import type { Role } from '../api/types';
import { APP_LOCALE } from '../constants/locale';
import { ROLE_LABELS, ROLES } from '../constants/roles';

/**
 * Tells whether a value is a role that the app knows.
 *
 * @param value A role from the API or the session, of any type.
 * @returns Whether it is `admin`, `editor` or `viewer`.
 */
export function isRole(value: unknown): value is Role {
  return ROLES.some((role) => role === value);
}

/**
 * Gives the name of a role, as the pills of the team and the invitation dialog write it.
 *
 * @param role Role from the API, of any type.
 * @returns Its name, or an empty text for an unknown role.
 * @example getRoleLabel('editor') // "Rédacteur"
 */
export function getRoleLabel(role: unknown): string {
  return isRole(role) ? ROLE_LABELS[role] : '';
}

/**
 * Gives the name of a role inside a sentence, in lowercase, as the sent step of the InviteMember
 * mockup writes it.
 *
 * @param role Role from the API, of any type.
 * @returns Its name in lowercase, or an empty text for an unknown role.
 * @example getRoleName('editor') // "rédacteur"
 */
export function getRoleName(role: unknown): string {
  return getRoleLabel(role).toLocaleLowerCase(APP_LOCALE);
}
