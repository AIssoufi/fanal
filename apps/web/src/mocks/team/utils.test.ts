import { describe, expect, it } from 'vitest';

import { DEMO_ACCOUNT } from '../auth/constants';
import { createMockAuthState } from '../auth/utils';
import { MOCK_TEAM_SEEDS } from './constants';
import type { MockMember, MockTeamState } from './types';
import {
  addMockInvitation,
  findInvitationConflict,
  isRole,
  joinMockTeam,
  leavesNoAdmin,
  readMockInvitation,
  readMockMemberChanges,
  reviewOf,
  toMemberResponse,
} from './utils';

/** Time of the calls of the tests: 3 December 2026, 9:00 in Paris. */
const NOW = Date.parse('2026-12-03T08:00:00Z');

/**
 * Builds a state with the team of the Accounts mockup and no invitation.
 *
 * @returns A new state.
 */
function buildState(): MockTeamState {
  return { members: MOCK_TEAM_SEEDS.map((member) => ({ ...member })), invitations: [] };
}

/**
 * Returns a member of the seeds, which the tests expect to be there.
 *
 * @param index Rank of the member in the seeds.
 * @returns The member.
 */
function seedAt(index: number): MockMember {
  const member = MOCK_TEAM_SEEDS[index];
  if (!member) {
    throw new Error(`No member of rank ${String(index)} in the seeds.`);
  }
  return member;
}

/** Camille Roux, admin of Maison Lumen, as the seeds hold her. */
const CAMILLE = seedAt(0);

/** Hugo Martin, editor of Maison Lumen, as the seeds hold him. */
const HUGO_MEMBER = seedAt(1);

describe('joinMockTeam', () => {
  it('returns the team of a member without adding them again', () => {
    const state = buildState();
    const account = { ...DEMO_ACCOUNT, workspace: { ...DEMO_ACCOUNT.workspace } };

    const members = joinMockTeam({ state, account, now: NOW });

    expect(members.map(({ name }) => name)).toEqual(['Camille Roux', 'Hugo Martin']);
    expect(state.members).toHaveLength(2);
  });

  it('adds an account of another workspace to its own team, once', () => {
    const state = buildState();
    const account = {
      ...DEMO_ACCOUNT,
      id: 'nina',
      name: 'Nina Roy',
      email: 'nina@atelier-nord.fr',
      workspace: {
        id: 'atelier-nord',
        name: 'Atelier Nord',
        role: 'admin' as const,
        requires_review: false,
      },
    };

    joinMockTeam({ state, account, now: NOW });
    const members = joinMockTeam({ state, account, now: NOW });

    expect(members).toEqual([
      {
        workspaceId: 'atelier-nord',
        user_id: 'nina',
        name: 'Nina Roy',
        email: 'nina@atelier-nord.fr',
        role: 'admin',
        requires_review: false,
        joined_at: '2026-12-03T08:00:00.000Z',
      },
    ]);
    expect(state.members).toHaveLength(3);
  });
});

describe('toMemberResponse', () => {
  it('drops the workspace that the mocks keep', () => {
    expect(toMemberResponse(HUGO_MEMBER)).toEqual({
      user_id: HUGO_MEMBER.user_id,
      name: 'Hugo Martin',
      email: 'hugo@maisonlumen.fr',
      role: 'editor',
      requires_review: true,
      joined_at: HUGO_MEMBER.joined_at,
    });
  });
});

describe('isRole', () => {
  it.each(['admin', 'editor', 'viewer'])('takes %s', (value) => {
    expect(isRole(value)).toBe(true);
  });

  it.each(['owner', 'Admin', '', null, undefined, 1])('refuses %j', (value) => {
    expect(isRole(value)).toBe(false);
  });
});

describe('reviewOf', () => {
  it.each([
    ['editor', true, true],
    ['editor', false, false],
    ['admin', true, false],
    ['viewer', true, false],
  ] as const)('keeps a review of %s asked %s as %s', (role, requiresReview, expected) => {
    expect(reviewOf({ role, requiresReview })).toBe(expected);
  });
});

describe('readMockMemberChanges', () => {
  it('reads a role and a review', () => {
    expect(readMockMemberChanges({ role: 'viewer', requires_review: false })).toEqual({
      changes: { role: 'viewer', requiresReview: false },
    });
  });

  it.each([{}, { role: null, requires_review: null }, undefined, 'texte', []])(
    'keeps everything for %j',
    (body) => {
      expect(readMockMemberChanges(body)).toEqual({
        changes: { role: undefined, requiresReview: undefined },
      });
    },
  );

  it('lists each refused field', () => {
    expect(readMockMemberChanges({ role: 'owner', requires_review: 'oui' })).toEqual({
      issues: [
        { field: 'role', code: 'enum' },
        { field: 'requires_review', code: 'bool_type' },
      ],
    });
  });
});

describe('leavesNoAdmin', () => {
  it('refuses to demote the last admin', () => {
    expect(leavesNoAdmin({ members: MOCK_TEAM_SEEDS, member: CAMILLE, role: 'viewer' })).toBe(true);
  });

  it('lets the last admin stay admin', () => {
    expect(leavesNoAdmin({ members: MOCK_TEAM_SEEDS, member: CAMILLE, role: 'admin' })).toBe(false);
  });

  it('lets an admin step down when another one stays', () => {
    const members = [CAMILLE, { ...HUGO_MEMBER, role: 'admin' as const }];

    expect(leavesNoAdmin({ members, member: CAMILLE, role: 'editor' })).toBe(false);
  });

  it('lets an editor change', () => {
    expect(leavesNoAdmin({ members: MOCK_TEAM_SEEDS, member: HUGO_MEMBER, role: 'viewer' })).toBe(
      false,
    );
  });
});

describe('readMockInvitation', () => {
  it('reads the invitation, the address in lowercase, without review by default', () => {
    expect(readMockInvitation({ email: ' Lea@MaisonLumen.fr ', role: 'viewer' })).toEqual({
      request: { email: 'lea@maisonlumen.fr', role: 'viewer', requiresReview: false },
    });
  });

  it('lists each refused field of an empty body', () => {
    expect(readMockInvitation(undefined)).toEqual({
      issues: [
        { field: 'email', code: 'missing' },
        { field: 'role', code: 'missing' },
      ],
    });
  });

  it('refuses an address over 320 characters', () => {
    const email = `${'a'.repeat(310)}@maisonlumen.fr`;

    expect(readMockInvitation({ email, role: 'viewer' })).toEqual({
      issues: [{ field: 'email', code: 'string_too_long' }],
    });
  });
});

describe('findInvitationConflict', () => {
  const authState = createMockAuthState();

  it('finds a member of the workspace', () => {
    expect(
      findInvitationConflict({ authState, members: MOCK_TEAM_SEEDS, email: 'hugo@maisonlumen.fr' }),
    ).toBe('already-member');
  });

  it('finds an account of another workspace', () => {
    expect(findInvitationConflict({ authState, members: [], email: DEMO_ACCOUNT.email })).toBe(
      'member-elsewhere',
    );
  });

  it('finds nothing for a new address', () => {
    expect(
      findInvitationConflict({ authState, members: MOCK_TEAM_SEEDS, email: 'lea@maisonlumen.fr' }),
    ).toBeUndefined();
  });
});

describe('addMockInvitation', () => {
  /** Maison Lumen, as the session of Camille Roux gives it. */
  const MAISON_LUMEN = { id: CAMILLE.workspaceId, name: 'Maison Lumen' };

  it('saves the invitation for 7 days with a new link, and drops the review of a viewer', () => {
    const state = buildState();

    const sent = addMockInvitation({
      state,
      workspace: MAISON_LUMEN,
      invitedBy: 'Camille Roux',
      request: { email: 'lea@maisonlumen.fr', role: 'viewer', requiresReview: true },
      now: NOW,
    });

    expect(sent).toEqual({
      email: 'lea@maisonlumen.fr',
      role: 'viewer',
      requires_review: false,
      expires_at: '2026-12-10T08:00:00.000Z',
    });
    expect(state.invitations).toEqual([
      {
        workspaceId: CAMILLE.workspaceId,
        email: 'lea@maisonlumen.fr',
        role: 'viewer',
        requiresReview: false,
        expiresAt: '2026-12-10T08:00:00.000Z',
        token: expect.stringMatching(/^mock-invitation-[0-9a-f-]{36}$/) as unknown,
        workspaceName: 'Maison Lumen',
        invitedBy: 'Camille Roux',
        isAccepted: false,
      },
    ]);
  });

  it('replaces the pending invitation of the address to the workspace, with another link', () => {
    const state = buildState();
    const request = { email: 'lea@maisonlumen.fr', role: 'editor', requiresReview: true } as const;
    const params = { state, invitedBy: 'Camille Roux', request, now: NOW };

    addMockInvitation({ ...params, workspace: { id: 'atelier-nord', name: 'Atelier Nord' } });
    addMockInvitation({ ...params, workspace: MAISON_LUMEN });
    const firstToken = state.invitations[1]?.token;
    addMockInvitation({ ...params, workspace: MAISON_LUMEN });

    expect(state.invitations.map(({ workspaceId }) => workspaceId)).toEqual([
      'atelier-nord',
      CAMILLE.workspaceId,
    ]);
    expect(state.invitations[1]?.token).not.toBe(firstToken);
  });

  it('keeps an accepted invitation of the address, as a trace', () => {
    const state = buildState();
    const request = { email: 'lea@maisonlumen.fr', role: 'editor', requiresReview: true } as const;
    const params = { state, workspace: MAISON_LUMEN, invitedBy: 'Camille Roux', request, now: NOW };
    addMockInvitation(params);
    state.invitations.forEach((invitation) => {
      invitation.isAccepted = true;
    });

    addMockInvitation(params);

    expect(state.invitations.map(({ isAccepted }) => isAccepted)).toEqual([true, false]);
  });
});
