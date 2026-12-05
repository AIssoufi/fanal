import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../auth/constants';
import type { MockAuthState } from '../auth/types';
import { createMockAuthState } from '../auth/utils';
import { DEMO_INVITATION, MOCK_TEAM_SEEDS } from './constants';
import {
  acceptMockInvitation,
  createDemoInvitation,
  findAcceptIssues,
  findAcceptNameIssue,
  findInvitationTokenIssues,
  findOpenMockInvitation,
  toInvitationPreview,
} from './invitations';
import type { MockTeamState } from './types';

/** Time of the calls of the tests: 3 December 2026 at 8:00 UTC, the day of the mockups. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/** End of the demo invitation created at {@link NOW}: 7 days later. */
const DEMO_END = '2026-12-10T08:00:00.000Z';

/**
 * Builds a state of the team mocks with the team of the mockup and the invitation of the demo.
 *
 * @returns A new state.
 */
function buildTeamState(): MockTeamState {
  return {
    members: MOCK_TEAM_SEEDS.map((member) => ({ ...member })),
    invitations: [createDemoInvitation(NOW)],
  };
}

/**
 * Builds the states of the mocks and the demo invitation, as the mocks start.
 *
 * @returns The states and the invitation.
 */
function buildStates() {
  const teamState = buildTeamState();
  const authState: MockAuthState = createMockAuthState();
  const [invitation] = teamState.invitations;
  if (!invitation) {
    throw new Error('The demo invitation should be there.');
  }
  return { teamState, authState, invitation };
}

describe('createDemoInvitation', () => {
  it('invites lea@maisonlumen.fr to Maison Lumen for 7 days, on behalf of Camille Roux', () => {
    expect(createDemoInvitation(NOW)).toEqual({
      workspaceId: DEMO_ACCOUNT.workspace.id,
      email: 'lea@maisonlumen.fr',
      role: 'editor',
      requiresReview: true,
      expiresAt: DEMO_END,
      token: DEMO_INVITATION.token,
      workspaceName: 'Maison Lumen',
      invitedBy: 'Camille Roux',
      isAccepted: false,
    });
  });
});

describe('findInvitationTokenIssues', () => {
  it.each(['', 'mock-invitation-demo', 'a'.repeat(64), '🔥'.repeat(64)])(
    'takes the token %j',
    (token) => {
      expect(findInvitationTokenIssues(token)).toEqual([]);
    },
  );

  it.each(['a'.repeat(65), '🔥'.repeat(65)])('refuses a token over 64 characters', (token) => {
    expect(findInvitationTokenIssues(token)).toEqual([{ field: 'token', code: 'string_too_long' }]);
  });
});

describe('findOpenMockInvitation', () => {
  it('finds the invitation of the link until its last millisecond', () => {
    const state = buildTeamState();
    const lastMs = Date.parse(DEMO_END) - 1;

    expect(
      findOpenMockInvitation({ state, token: DEMO_INVITATION.token, now: lastMs })?.email,
    ).toBe('lea@maisonlumen.fr');
  });

  it.each([
    ['at its end', DEMO_INVITATION.token, Date.parse(DEMO_END)],
    ['after its end', DEMO_INVITATION.token, Date.parse(DEMO_END) + 1],
    ['of another token', 'mock-invitation-other', NOW],
    ['of an empty token', '', NOW],
  ])('finds nothing %s', (_case, token, now) => {
    expect(findOpenMockInvitation({ state: buildTeamState(), token, now })).toBeUndefined();
  });

  it('finds nothing once accepted', () => {
    const state = buildTeamState();
    state.invitations.forEach((invitation) => {
      invitation.isAccepted = true;
    });

    expect(
      findOpenMockInvitation({ state, token: DEMO_INVITATION.token, now: NOW }),
    ).toBeUndefined();
  });
});

describe('toInvitationPreview', () => {
  it('tells the invitation of an address without an account', () => {
    const { authState, invitation } = buildStates();

    expect(toInvitationPreview({ invitation, authState })).toEqual({
      email: 'lea@maisonlumen.fr',
      workspace_name: 'Maison Lumen',
      invited_by: 'Camille Roux',
      role: 'editor',
      requires_review: true,
      expires_at: invitation.expiresAt,
      has_account: false,
    });
  });

  it('tells an address with an account, and an admin whose account is gone', () => {
    const { authState, invitation } = buildStates();

    const preview = toInvitationPreview({
      invitation: { ...invitation, email: DEMO_ACCOUNT.email, invitedBy: null },
      authState,
    });

    expect(preview).toMatchObject({ has_account: true, invited_by: null });
  });
});

describe('findAcceptNameIssue', () => {
  it.each([
    ['', 'blank_name'],
    ['   ', 'blank_name'],
    ['a'.repeat(121), 'string_too_long'],
    ['Léa Moreau', undefined],
    ['a'.repeat(120), undefined],
  ])('answers %j with %j', (name, issue) => {
    expect(findAcceptNameIssue(name)).toBe(issue);
  });
});

describe('findAcceptIssues', () => {
  it('takes the name and the password of a new account', () => {
    expect(
      findAcceptIssues({
        body: { name: 'Léa Moreau', password: 'Verrerie2026' },
        hasAccount: false,
      }),
    ).toEqual([]);
  });

  it.each([
    [
      null,
      [
        { field: 'name', code: 'blank_name' },
        { field: 'password', code: 'missing' },
      ],
    ],
    [
      'texte',
      [
        { field: 'name', code: 'blank_name' },
        { field: 'password', code: 'missing' },
      ],
    ],
    [{ name: 'Léa', password: '' }, [{ field: 'password', code: 'string_too_short' }]],
    [{ name: 'Léa', password: 12 }, [{ field: 'password', code: 'string_type' }]],
  ])('refuses the new account %j', (body, issues) => {
    expect(findAcceptIssues({ body, hasAccount: false })).toEqual(issues);
  });

  it('asks only the password of an account, whatever its rules', () => {
    expect(findAcceptIssues({ body: { password: 'court' }, hasAccount: true })).toEqual([]);
    expect(findAcceptIssues({ body: { name: 7 }, hasAccount: true })).toEqual([
      { field: 'password', code: 'missing' },
    ]);
    expect(findAcceptIssues({ body: { password: '' }, hasAccount: true })).toEqual([
      { field: 'password', code: 'string_too_short' },
    ]);
  });
});

describe('acceptMockInvitation', () => {
  it('creates the account in the workspace of the invitation, which then closes', () => {
    const { teamState, authState, invitation } = buildStates();

    const { account } = acceptMockInvitation({
      teamState,
      authState,
      invitation,
      body: { name: ' Léa Moreau ', password: 'Verrerie2026' },
      now: NOW,
    });

    expect(account).toMatchObject({
      email: 'lea@maisonlumen.fr',
      name: 'Léa Moreau',
      password: 'Verrerie2026',
      timeZone: 'Europe/Paris',
      passwordChangedAt: '2026-12-03T08:00:00.000Z',
      workspace: { id: DEMO_ACCOUNT.workspace.id, name: 'Maison Lumen', role: 'editor' },
    });
    expect(authState.accounts.at(-1)).toBe(account);
    expect(teamState.members.at(-1)).toEqual({
      workspaceId: DEMO_ACCOUNT.workspace.id,
      user_id: account?.id,
      name: 'Léa Moreau',
      email: 'lea@maisonlumen.fr',
      role: 'editor',
      requires_review: true,
      joined_at: '2026-12-03T08:00:00.000Z',
    });
    expect(invitation.isAccepted).toBe(true);
  });

  it.each([
    ['a wrong password', 'Inconnu2026', 'invalid-credentials'],
    ['the right password', DEMO_ACCOUNT.password, 'already-member'],
  ])('refuses an account with %s, and keeps the invitation open', (_case, password, code) => {
    const { teamState, authState, invitation } = buildStates();
    const accounts = authState.accounts.length;

    const { problem } = acceptMockInvitation({
      teamState,
      authState,
      invitation: { ...invitation, email: DEMO_ACCOUNT.email },
      body: { password },
      now: NOW,
    });

    expect(problem?.code).toBe(code);
    expect(authState.accounts).toHaveLength(accounts);
    expect(teamState.members).toHaveLength(MOCK_TEAM_SEEDS.length);
    expect(invitation.isAccepted).toBe(false);
  });
});
