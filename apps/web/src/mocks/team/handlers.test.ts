import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { apiClient } from '../../api/client';
import { getProblemCode } from '../../api/problems';
import {
  acceptInvitation,
  inviteMember,
  listMembers,
  readInvitation,
  requestEditorAccess,
  updateMember,
} from '../../api/team';
import type { Role } from '../../api/types';
import {
  openDemoAdminTestSession,
  openDemoTestSession,
  openTestSession,
  openViewerTestSession,
  signInWithMocks,
} from '../../test/session';
import { DEMO_ACCOUNT, MOCK_DEMO_LOCKS } from '../auth/constants';
import { mockAuthState } from '../auth/state';
import { findMockAccount } from '../auth/utils';
import { HUGO } from '../posts/constants';
import { DEMO_INVITATION, DEMO_VIEWER_INVITATION } from './constants';
import { mockTeamState } from './state';

/** Address of Léa, whom the InviteMember mockup invites. */
const LEA_EMAIL = 'lea@maisonlumen.fr';

/**
 * Changes the workspace of the demo account, as another workspace or role would be.
 *
 * @param changes New id or role of the workspace.
 */
function changeWorkspace(changes: { id?: string; role?: Role }) {
  const [account] = mockAuthState.accounts;
  if (account) {
    account.workspace = { ...account.workspace, ...changes };
  }
}

/**
 * Reads the problem code of a call that should fail.
 *
 * @param call Call to the API.
 * @returns The code of its problem.
 */
async function problemOf(call: Promise<unknown>): Promise<string | undefined> {
  const error: unknown = await call.catch((caught: unknown) => caught);
  if (!(error instanceof ApiError)) {
    throw new Error('The call should fail with an ApiError.');
  }
  return getProblemCode(error);
}

describe('teamHandlers', () => {
  it('lists the team of Maison Lumen of the Accounts mockup', async () => {
    openTestSession();

    const { items } = await listMembers();

    expect(items.map(({ name, role, requires_review }) => [name, role, requires_review])).toEqual([
      ['Camille Roux', 'admin', false],
      ['Hugo Martin', 'editor', true],
    ]);
    expect(items[0]).not.toHaveProperty('workspaceId');
  });

  it('lists the account alone in another workspace', async () => {
    openTestSession();
    changeWorkspace({ id: 'autre-espace' });

    const { items } = await listMembers();

    expect(items.map(({ email, role }) => [email, role])).toEqual([[DEMO_ACCOUNT.email, 'admin']]);
  });

  it('answers 401 without a session', async () => {
    await expect(listMembers()).rejects.toMatchObject({ status: 401 });
    await expect(updateMember({ userId: HUGO.id, changes: {} })).rejects.toMatchObject({
      status: 401,
    });
    await expect(
      inviteMember({ email: LEA_EMAIL, role: 'viewer', requires_review: false }),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('lifts the review of an editor and keeps it for the next reads', async () => {
    openTestSession();

    const member = await updateMember({ userId: HUGO.id, changes: { requires_review: false } });

    expect(member).toMatchObject({ role: 'editor', requires_review: false });
    const { items } = await listMembers();
    expect(items[1]?.requires_review).toBe(false);
  });

  it('drops the review of a role without one', async () => {
    openTestSession();

    const member = await updateMember({
      userId: HUGO.id,
      changes: { role: 'viewer', requires_review: true },
    });

    expect(member).toMatchObject({ role: 'viewer', requires_review: false });
  });

  it('keeps the last admin, and lets one step down once another is there', async () => {
    openTestSession();

    expect(
      await problemOf(updateMember({ userId: DEMO_ACCOUNT.id, changes: { role: 'editor' } })),
    ).toBe('last-admin');

    await updateMember({ userId: HUGO.id, changes: { role: 'admin' } });
    const camille = await updateMember({ userId: DEMO_ACCOUNT.id, changes: { role: 'editor' } });

    expect(camille.role).toBe('editor');
    expect(mockAuthState.accounts[0]?.workspace.role).toBe('editor');
  });

  it.each<Role>(['editor', 'viewer'])('refuses the changes of an %s', async (role) => {
    await signInWithMocks();
    changeWorkspace({ role });

    expect(await problemOf(updateMember({ userId: HUGO.id, changes: { role: 'admin' } }))).toBe(
      'role-not-allowed',
    );
    expect(
      await problemOf(inviteMember({ email: LEA_EMAIL, role: 'viewer', requires_review: false })),
    ).toBe('role-not-allowed');
  });

  it.each([
    ['an editor', openDemoTestSession],
    ['an admin', openDemoAdminTestSession],
  ])('refuses the changes of the shared demo account, as %s', async (_role, openSession) => {
    await openSession();
    const team = structuredClone(mockTeamState.members);
    const invitations = structuredClone(mockTeamState.invitations);

    await expect(
      updateMember({ userId: HUGO.id, changes: { requires_review: false } }),
    ).rejects.toMatchObject({ status: 403, problem: { detail: MOCK_DEMO_LOCKS.memberChange } });
    await expect(
      inviteMember({ email: LEA_EMAIL, role: 'editor', requires_review: true }),
    ).rejects.toMatchObject({ status: 403, problem: { detail: MOCK_DEMO_LOCKS.invitation } });

    expect(mockTeamState.members).toEqual(team);
    expect(mockTeamState.invitations).toEqual(invitations);
  });

  it('answers 404 for a user who is no member of the workspace', async () => {
    openTestSession();

    expect(await problemOf(updateMember({ userId: 'inconnu', changes: {} }))).toBe(
      'member-not-found',
    );
  });

  it.each([
    [{ role: 'owner' }, [{ field: 'role', code: 'enum' }]],
    [{ requires_review: 'oui' }, [{ field: 'requires_review', code: 'bool_type' }]],
  ])('refuses the change %j', async (changes, errors) => {
    openTestSession();

    const error: unknown = await updateMember({
      userId: HUGO.id,
      changes: changes as never,
    }).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422, problem: { errors } });
  });

  it('invites Léa as an editor whose posts go through a review, for 7 days', async () => {
    openTestSession();
    const before = Date.now();

    const sent = await inviteMember({
      email: ' Lea@MaisonLumen.fr ',
      role: 'editor',
      requires_review: true,
    });

    expect(sent).toMatchObject({ email: LEA_EMAIL, role: 'editor', requires_review: true });
    const lifetimeMs = Date.parse(sent.expires_at) - before;
    expect(lifetimeMs).toBeGreaterThanOrEqual(7 * 24 * 60 * 60 * 1000);
    expect(lifetimeMs).toBeLessThan(7 * 24 * 60 * 60 * 1000 + 60_000);
  });

  it('replaces the pending invitation of an address', async () => {
    openTestSession();

    await inviteMember({ email: LEA_EMAIL, role: 'viewer', requires_review: false });
    await inviteMember({ email: 'paul@maisonlumen.fr', role: 'viewer', requires_review: false });
    const sent = await inviteMember({ email: LEA_EMAIL, role: 'admin', requires_review: true });

    expect(sent.requires_review).toBe(false);
    expect(mockTeamState.invitations.map(({ email, role }) => [email, role])).toEqual([
      [DEMO_VIEWER_INVITATION.email, DEMO_VIEWER_INVITATION.role],
      ['paul@maisonlumen.fr', 'viewer'],
      [LEA_EMAIL, 'admin'],
    ]);
  });

  it('refuses a member of the workspace and an account of another one', async () => {
    openTestSession();
    mockAuthState.accounts.push({
      ...DEMO_ACCOUNT,
      id: 'nina',
      email: 'nina@atelier-nord.fr',
      workspace: {
        id: 'atelier-nord',
        name: 'Atelier Nord',
        role: 'admin',
        requires_review: false,
      },
    });

    expect(
      await problemOf(
        inviteMember({ email: 'HUGO@maisonlumen.fr', role: 'viewer', requires_review: false }),
      ),
    ).toBe('already-member');
    expect(
      await problemOf(
        inviteMember({ email: 'nina@atelier-nord.fr', role: 'viewer', requires_review: false }),
      ),
    ).toBe('member-elsewhere');
    expect(mockTeamState.invitations.map(({ token }) => token)).toEqual([
      DEMO_INVITATION.token,
      DEMO_VIEWER_INVITATION.token,
    ]);
  });

  it.each([
    [{ email: 'lea@maisonlumen', role: 'editor' }, [{ field: 'email', code: 'incomplete_email' }]],
    [{ role: 'editor' }, [{ field: 'email', code: 'missing' }]],
    [{ email: 42, role: 'editor' }, [{ field: 'email', code: 'string_type' }]],
    [{ email: LEA_EMAIL }, [{ field: 'role', code: 'missing' }]],
    [{ email: LEA_EMAIL, role: 'owner' }, [{ field: 'role', code: 'enum' }]],
    [
      { email: LEA_EMAIL, role: 'editor', requires_review: null },
      [{ field: 'requires_review', code: 'bool_type' }],
    ],
  ])('refuses the invitation %j', async (body, errors) => {
    openTestSession();

    const error: unknown = await inviteMember(body as never).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422, problem: { errors } });
    expect(mockTeamState.invitations.map(({ token }) => token)).toEqual([
      DEMO_INVITATION.token,
      DEMO_VIEWER_INVITATION.token,
    ]);
  });
});

/**
 * Adds a pending invitation of an address that has an account, to Maison Lumen or another
 * workspace.
 *
 * @param params The address and the workspace of the invitation.
 * @returns The token of its link.
 */
function inviteAccount({ email, workspaceId }: { email: string; workspaceId: string }): string {
  const token = 'mock-invitation-account';
  mockTeamState.invitations.push({
    workspaceId,
    email,
    role: 'viewer',
    requiresReview: false,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    token,
    workspaceName: 'Maison Lumen',
    invitedBy: null,
    isAccepted: false,
  });
  return token;
}

/** Password of a new account that follows the rules of the sign-up. */
const NEW_PASSWORD = 'Verrerie2026';

describe('teamHandlers, links of the invitations', () => {
  it('tells the invitation of the demo without a session', async () => {
    expect(await readInvitation(DEMO_INVITATION.token)).toEqual({
      email: LEA_EMAIL,
      workspace_name: 'Maison Lumen',
      invited_by: 'Camille Roux',
      role: 'editor',
      requires_review: true,
      expires_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/u) as unknown,
      has_account: false,
    });
  });

  it('tells an invitation sent by an admin, through the token of its link', async () => {
    openTestSession();
    await inviteMember({ email: 'paul@maisonlumen.fr', role: 'viewer', requires_review: false });
    const token = mockTeamState.invitations.at(-1)?.token ?? '';

    expect(await readInvitation(token)).toMatchObject({
      email: 'paul@maisonlumen.fr',
      role: 'viewer',
      invited_by: 'Camille Roux',
    });
  });

  it('answers 404 for a link unknown, replaced, accepted or expired', async () => {
    openTestSession();
    await inviteMember({ email: LEA_EMAIL, role: 'viewer', requires_review: false });
    const expiredToken = inviteAccount({ email: 'paul@maisonlumen.fr', workspaceId: 'x' });
    const expired = mockTeamState.invitations.at(-1);
    if (expired) {
      expired.expiresAt = new Date(Date.now()).toISOString();
    }

    expect(await problemOf(readInvitation('mock-invitation-unknown'))).toBe('invitation-not-found');
    expect(await problemOf(readInvitation(DEMO_INVITATION.token))).toBe('invitation-not-found');
    expect(await problemOf(readInvitation(expiredToken))).toBe('invitation-not-found');
  });

  it('refuses a token over 64 characters with 422, and reads one of 64', async () => {
    const error: unknown = await readInvitation('a'.repeat(65)).catch((caught: unknown) => caught);

    expect(error).toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'token', code: 'string_too_long' }] },
    });
    expect(await problemOf(readInvitation('a'.repeat(64)))).toBe('invitation-not-found');
    expect(
      await problemOf(acceptInvitation({ token: 'a'.repeat(65), body: { password: 'x' } })),
    ).toBe('invalid-request');
  });

  it('creates the account of Léa in Maison Lumen, opens her session, then closes the link', async () => {
    const session = await acceptInvitation({
      token: DEMO_INVITATION.token,
      body: { name: '  Léa Moreau ', password: NEW_PASSWORD },
    });

    expect(session.user).toMatchObject({ email: LEA_EMAIL, name: 'Léa Moreau' });
    expect(session.workspace).toEqual({
      id: DEMO_ACCOUNT.workspace.id,
      name: 'Maison Lumen',
      role: 'editor',
      requires_review: true,
    });
    expect(
      findMockAccount({ state: mockAuthState, email: LEA_EMAIL, password: NEW_PASSWORD }),
    ).toBeDefined();
    openTestSession();
    const { items } = await listMembers();
    expect(items.map(({ name, role, requires_review }) => [name, role, requires_review])).toEqual([
      ['Camille Roux', 'admin', false],
      ['Hugo Martin', 'editor', true],
      ['Léa Moreau', 'editor', true],
    ]);
    expect(await problemOf(readInvitation(DEMO_INVITATION.token))).toBe('invitation-not-found');
    expect(
      await problemOf(
        acceptInvitation({
          token: DEMO_INVITATION.token,
          body: { name: 'Léa Moreau', password: NEW_PASSWORD },
        }),
      ),
    ).toBe('invitation-not-found');
  });

  it.each([
    [{ password: NEW_PASSWORD }, [{ field: 'name', code: 'blank_name' }]],
    [{ name: '   ', password: NEW_PASSWORD }, [{ field: 'name', code: 'blank_name' }]],
    [{ name: 'Léa Moreau', password: 'verrerie' }, [{ field: 'password', code: 'password_rules' }]],
    [{ name: 'Léa Moreau' }, [{ field: 'password', code: 'missing' }]],
    [{ name: 7, password: NEW_PASSWORD }, [{ field: 'name', code: 'string_type' }]],
  ])('refuses the new account %j, and keeps the link', async (body, errors) => {
    const error: unknown = await acceptInvitation({
      token: DEMO_INVITATION.token,
      body: body as never,
    }).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 422, problem: { errors } });
    expect(await readInvitation(DEMO_INVITATION.token)).toMatchObject({ email: LEA_EMAIL });
  });

  it('asks the password alone of an address with an account, and refuses a wrong one', async () => {
    const token = inviteAccount({ email: DEMO_ACCOUNT.email, workspaceId: 'atelier-nord' });

    expect(await readInvitation(token)).toMatchObject({ has_account: true, invited_by: null });
    const error: unknown = await acceptInvitation({ token, body: {} as never }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toMatchObject({
      status: 422,
      problem: { errors: [{ field: 'password', code: 'missing' }] },
    });
    expect(await problemOf(acceptInvitation({ token, body: { password: 'Inconnu2026' } }))).toBe(
      'invalid-credentials',
    );
  });

  it.each([
    ['another workspace', 'atelier-nord', 'member-elsewhere'],
    ['the workspace', DEMO_ACCOUNT.workspace.id, 'already-member'],
  ])('refuses an account of %s once its password is right', async (_case, workspaceId, code) => {
    const token = inviteAccount({ email: DEMO_ACCOUNT.email, workspaceId });

    expect(
      await problemOf(acceptInvitation({ token, body: { password: DEMO_ACCOUNT.password } })),
    ).toBe(code);
  });
});

describe('teamHandlers, requests of the editor role', () => {
  it('names the first admin of the team to a viewer, with the 202 of the API', async () => {
    await openViewerTestSession();

    const { data, response } = await apiClient.POST('/access-requests');

    expect(response.status).toBe(202);
    expect(data).toEqual({ admin_name: 'Camille Roux' });
  });

  it('names the admin who joined first, when the team has several', async () => {
    await openViewerTestSession();
    for (const member of mockTeamState.members) {
      member.role = member.role === 'editor' ? 'admin' : member.role;
    }

    expect(await requestEditorAccess()).toEqual({ admin_name: 'Camille Roux' });
  });

  it.each<Role>(['admin', 'editor'])('refuses the request of an %s', async (role) => {
    openTestSession();
    changeWorkspace({ role });

    expect(await problemOf(requestEditorAccess())).toBe('access-not-needed');
  });

  it('refuses the request of a workspace without an admin', async () => {
    await openViewerTestSession();
    for (const member of mockTeamState.members) {
      member.role = member.role === 'admin' ? 'editor' : member.role;
    }

    expect(await problemOf(requestEditorAccess())).toBe('no-admin');
  });

  it('asks for a session', async () => {
    expect(await problemOf(requestEditorAccess())).toBe('invalid-access-token');
  });
});
