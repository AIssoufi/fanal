import type { Role } from '../../../api/types';

/** Roles in the order of the InviteMember mockup. */
export const ROLES: readonly Role[] = ['admin', 'editor', 'viewer'];

/** Roles whose posts may go through a review, as the API allows: an editor's only. */
export const REVIEWED_ROLES: ReadonlySet<Role> = new Set(['editor']);

/** Role that the invitation dialog starts with, as in the InviteMember mockup. */
export const DEFAULT_INVITE_ROLE: Role = 'editor';

/** Whether the invitation dialog starts with the review ticked, as in the InviteMember mockup. */
export const DEFAULT_INVITE_REVIEW = true;
