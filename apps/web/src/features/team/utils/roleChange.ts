import { getRoleName, isRole } from '../../../utils/roles';
import { stripBlanks } from '../../auth/utils/rules';
import { ADMIN_ROLE } from '../constants/roles';
import { ROLE_CHANGE_TEXTS, TEAM_TEXTS } from '../constants/texts';

/** What a member shows of themselves, as the API answers it. */
export interface NamedMember {
  /** Name of the member. */
  name?: unknown;
  /** Address of the member, which names them when the name is blank. */
  email?: unknown;
}

/**
 * Gives the name that the role menu and the toasts write for a member: their name, or their
 * address when the name is blank.
 *
 * @param member The member, as the API answers it.
 * @returns The name, the address, or an empty text without either.
 * @example getMemberName({ name: ' Paul Garnier ', email: 'paul@maisonlumen.fr' }) // "Paul Garnier"
 */
export function getMemberName(member: NamedMember | null | undefined): string {
  const name = typeof member?.name === 'string' ? stripBlanks(member.name) : '';
  if (name !== '') {
    return name;
  }
  return typeof member?.email === 'string' ? stripBlanks(member.email) : '';
}

/** Parameters of {@link formatRoleLabel}. */
export interface FormatRoleLabelParams {
  /** Name of the member, from {@link getMemberName}. */
  name: string;
  /** Whether the member is the signed-in user, whose label ends with « (vous) ». */
  isSelf?: boolean;
}

/**
 * Writes the label of the role menu of a member, from the TeamRoles mockup.
 *
 * @param params The name and whether it is the signed-in user.
 * @returns The label.
 * @example formatRoleLabel({ name: 'Camille Roux', isSelf: true }) // "Rôle de Camille Roux (vous)"
 */
export function formatRoleLabel({ name, isSelf = false }: FormatRoleLabelParams): string {
  const label = `${ROLE_CHANGE_TEXTS.labelPrefix} ${name}`;
  return isSelf ? `${label} ${TEAM_TEXTS.self}` : label;
}

/** Parameters of {@link formatRoleChanged}. */
export interface FormatRoleChangedParams {
  /** Name of the member, from {@link getMemberName}. */
  name: string;
  /** New role of the member, as the API answered it. */
  role: unknown;
}

/**
 * Writes the toast of a role that changed, from the TeamRoles mockup, the role in lowercase.
 *
 * @param params The member and their new role.
 * @returns The message of the toast.
 * @example
 * formatRoleChanged({ name: 'Paul Garnier', role: 'editor' })
 * // "Paul Garnier est maintenant rédacteur. Un e-mail l’en informe."
 */
export function formatRoleChanged({ name, role }: FormatRoleChangedParams): string {
  const { changedMiddle, changedEnd } = ROLE_CHANGE_TEXTS;
  return `${name} ${changedMiddle} ${getRoleName(role)}. ${changedEnd}`;
}

/**
 * Writes the toast of the change of their own role by an admin, from the TeamRoles mockup.
 *
 * @param role New role of the admin, as the API answered it.
 * @returns « Vous êtes maintenant rédacteur. », or `undefined` for an unknown role, which gets no
 *   toast.
 * @example formatOwnRoleChanged('viewer') // "Vous êtes maintenant lecteur."
 */
export function formatOwnRoleChanged(role: unknown): string | undefined {
  const name = getRoleName(role);
  return name === '' ? undefined : `${ROLE_CHANGE_TEXTS.selfChanged} ${name}.`;
}

/**
 * Writes the toast of a role that the API did not change, from the TeamRoles mockup.
 *
 * @param name Name of the member, from {@link getMemberName}.
 * @returns The message of the toast.
 * @example formatRoleFailed('Paul Garnier') // "Le rôle de Paul Garnier n’a pas pu être changé."
 */
export function formatRoleFailed(name: string): string {
  return `${ROLE_CHANGE_TEXTS.failedStart} ${name} ${ROLE_CHANGE_TEXTS.failedEnd}`;
}

/**
 * Writes the text of the confirmation that an admin gives before leaving their role, from the
 * TeamRoles mockup, which tells it for « rédacteur »; « lecteur » takes the same sentence.
 *
 * @param role Role that the admin chose.
 * @returns The text, which leaves the role out when it is unknown.
 * @example formatDemotionDescription('viewer') // "Vous deviendrez lecteur. Vous ne pourrez plus…"
 */
export function formatDemotionDescription(role: unknown): string {
  const name = getRoleName(role);
  const start = name === '' ? '' : `${ROLE_CHANGE_TEXTS.demotionStart} ${name}. `;
  return `${start}${ROLE_CHANGE_TEXTS.demotionEnd}`;
}

/**
 * Writes the button that confirms that an admin leaves their role, from the TeamRoles mockup.
 *
 * @param role Role that the admin chose.
 * @returns The label, such as « Devenir rédacteur », or « Devenir » alone for an unknown role.
 * @example formatBecomeRole('editor') // "Devenir rédacteur"
 */
export function formatBecomeRole(role: unknown): string {
  return stripBlanks(`${ROLE_CHANGE_TEXTS.becomePrefix} ${getRoleName(role)}`);
}

/** Parameters of {@link isDemotion}. */
export interface IsDemotionParams {
  /** Whether the member is the signed-in user. */
  isSelf: boolean;
  /** Role of the member before the change. */
  from: unknown;
  /** Role that the menu chose. */
  to: unknown;
}

/**
 * Tells whether a change of role takes an admin out of their own role, the only change that asks
 * for a confirmation: the admin loses this page.
 *
 * @param params The member and the two roles.
 * @returns Whether the change needs « Ne plus être administrateur ? ».
 */
export function isDemotion({ isSelf, from, to }: IsDemotionParams): boolean {
  const leavesAdmin = from === ADMIN_ROLE && to !== ADMIN_ROLE;
  return isSelf && leavesAdmin;
}

/** A member of the team, of whom only the role counts here. */
export interface RoledMember {
  /** Role of the member. */
  role?: unknown;
}

/**
 * Counts the admins of the team, to tell whether the signed-in admin is the only one.
 *
 * @param members Members of the team, possibly missing.
 * @returns How many of them are admins.
 */
export function countAdmins(members: readonly RoledMember[] | null | undefined): number {
  return (members ?? []).filter(({ role }) => role === ADMIN_ROLE).length;
}

/** What the role cell of a member shows. */
export type RoleCell = 'menu' | 'soleAdmin' | 'pill';

/** Parameters of {@link getRoleCell}. */
export interface GetRoleCellParams {
  /** Role of the member. */
  role: unknown;
  /** Whether the signed-in user may change the team: an admin. */
  canManage: boolean;
  /** Whether the member is the signed-in user. */
  isSelf: boolean;
  /** Whether the workspace has a single admin. */
  isSoleAdmin: boolean;
}

/**
 * Picks what the role cell of a member shows, as in the TeamRoles mockup: an admin changes the
 * role of each member in a menu, theirs too while another admin remains; the only admin keeps
 * their pill, with a hint that tells why. The other members, and a role that the app does not
 * know, read a pill.
 *
 * @param params The member and the user.
 * @returns `menu`, `soleAdmin` for the pill with its hint, or `pill`.
 * @example getRoleCell({ role: 'admin', canManage: true, isSelf: true, isSoleAdmin: true }) // "soleAdmin"
 */
export function getRoleCell({ role, canManage, isSelf, isSoleAdmin }: GetRoleCellParams): RoleCell {
  const isMenuShown = canManage && isRole(role);
  if (!isMenuShown) {
    return 'pill';
  }
  const isOnlyAdminSelf = isSelf && isSoleAdmin;
  return isOnlyAdminSelf ? 'soleAdmin' : 'menu';
}
