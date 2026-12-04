import type { Role } from '../../api/types';
import { DEMO_ACCOUNT } from '../auth/constants';
import { HUGO } from '../posts/constants';
import type { MockMember } from './types';

/** Roles of a member, as the API knows them. */
export const MOCK_ROLES: readonly Role[] = ['admin', 'editor', 'viewer'];

/** Roles whose posts may go through a review: the API keeps `false` for the others. */
export const MOCK_REVIEWED_ROLES: ReadonlySet<Role> = new Set(['editor']);

/** Lifetime of the link of an invitation, in milliseconds: 7 days, as the API. */
export const MOCK_INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

/** Fewest admins that a workspace keeps, as the API. */
export const MOCK_MIN_ADMINS = 1;

/** Start of the tokens of the invitation links of the mocks, followed by a random id. */
export const MOCK_INVITATION_TOKEN_PREFIX = 'mock-invitation-';

/**
 * Most characters of the token of an invitation link that the API reads, as
 * `INVITATION_TOKEN_MAX_LENGTH` of `fanal/api/team/schemas.py`.
 */
export const INVITATION_TOKEN_MAX_LENGTH = 64;

/**
 * Invitation of the demo, pending each time the mocks start: in development,
 * `/invitation?jeton=mock-invitation-demo` opens the invitation that Camille Roux sent to
 * lea@maisonlumen.fr, an address without an account, as an editor whose posts go through a review.
 */
export const DEMO_INVITATION = {
  token: 'mock-invitation-demo',
  email: 'lea@maisonlumen.fr',
  role: 'editor',
  requiresReview: true,
} as const;

/**
 * Invitation of a viewer, pending each time the mocks start: in development,
 * `/invitation?jeton=mock-invitation-lecteur` lets ines@maisonlumen.fr join Maison Lumen as a
 * viewer, who sees the access denied screen of the AccessDenied mockup in the editor.
 */
export const DEMO_VIEWER_INVITATION = {
  token: 'mock-invitation-lecteur',
  email: 'ines@maisonlumen.fr',
  role: 'viewer',
  requiresReview: false,
} as const;

/** Status of a request that the API accepted and handles later, such as an access request. */
export const ACCEPTED_STATUS = 202;

/**
 * Team of Maison Lumen in the Accounts mockup: Camille Roux, admin, then Hugo Martin, editor whose
 * posts go through a review.
 */
export const MOCK_TEAM_SEEDS: readonly MockMember[] = [
  {
    workspaceId: DEMO_ACCOUNT.workspace.id,
    user_id: DEMO_ACCOUNT.id,
    name: DEMO_ACCOUNT.name,
    email: DEMO_ACCOUNT.email,
    role: 'admin',
    requires_review: false,
    // The day the demo account chose its password, about three months before the mockups.
    joined_at: '2026-09-03T07:30:00Z',
  },
  {
    workspaceId: DEMO_ACCOUNT.workspace.id,
    user_id: HUGO.id,
    name: HUGO.name,
    email: 'hugo@maisonlumen.fr',
    role: 'editor',
    requires_review: true,
    joined_at: '2026-09-10T08:00:00Z',
  },
];

/** Problems of the team routes, as the API answers them. */
export const MOCK_TEAM_PROBLEMS = {
  invalidRequest: { status: 422, code: 'invalid-request', title: 'Invalid request' },
  roleNotAllowed: { status: 403, code: 'role-not-allowed', title: 'Role not allowed' },
  memberNotFound: { status: 404, code: 'member-not-found', title: 'Member not found' },
  lastAdmin: { status: 409, code: 'last-admin', title: 'Last admin' },
  alreadyMember: { status: 409, code: 'already-member', title: 'Already a member' },
  memberElsewhere: {
    status: 409,
    code: 'member-elsewhere',
    title: 'Member of another workspace',
  },
  invitationNotFound: { status: 404, code: 'invitation-not-found', title: 'Invitation not found' },
  accessNotNeeded: { status: 409, code: 'access-not-needed', title: 'Access not needed' },
  noAdmin: { status: 409, code: 'no-admin', title: 'No admin' },
} as const;
