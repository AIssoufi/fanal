import type { Role } from '../api/types';

/** Roles of a member, in the order of the InviteMember mockup. */
export const ROLES: readonly Role[] = ['admin', 'editor', 'viewer'];

/**
 * Names of the roles, those of the InviteMember mockup, for the team and the page of the link of
 * an invitation. The Accounts mockup writes "Administratrice" for Camille Roux: the API knows no
 * gender, so every admin is "Administrateur".
 */
export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  admin: 'Administrateur',
  editor: 'Rédacteur',
  viewer: 'Lecteur',
};
