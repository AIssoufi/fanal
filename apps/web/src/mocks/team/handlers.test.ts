import { describe, expect, it } from 'vitest';

import { ApiError } from '../../api/ApiError';
import { getProblemCode } from '../../api/problems';
import { inviteMember, listMembers, updateMember } from '../../api/team';
import type { Role } from '../../api/types';
import { openTestSession } from '../../test/session';
import { DEMO_ACCOUNT } from '../auth/constants';
import { mockAuthState } from '../auth/state';
import { HUGO } from '../posts/constants';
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
    openTestSession();
    changeWorkspace({ role });

    expect(await problemOf(updateMember({ userId: HUGO.id, changes: { role: 'admin' } }))).toBe(
      'role-not-allowed',
    );
    expect(
      await problemOf(inviteMember({ email: LEA_EMAIL, role: 'viewer', requires_review: false })),
    ).toBe('role-not-allowed');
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
      workspace: { id: 'atelier-nord', name: 'Atelier Nord', role: 'admin' },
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
    expect(mockTeamState.invitations).toEqual([]);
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
    expect(mockTeamState.invitations).toEqual([]);
  });
});
