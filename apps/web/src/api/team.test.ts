import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { HUGO } from '../mocks/posts/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { inviteMember, listMembers, membersQueryOptions, updateMember } from './team';

describe('listMembers', () => {
  it('reads the team of the workspace', async () => {
    openTestSession();

    const { items } = await listMembers();

    expect(items.map(({ email }) => email)).toEqual([
      'camille@maisonlumen.fr',
      'hugo@maisonlumen.fr',
    ]);
  });

  it('throws the server error of the API', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/members'), () => HttpResponse.json({}, { status: 503 })));

    await expect(listMembers()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/members'), () => HttpResponse.error()));

    await expect(listMembers()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('membersQueryOptions', () => {
  it('caches the team under one key', () => {
    expect(membersQueryOptions().queryKey).toEqual(['members']);
  });
});

describe('updateMember', () => {
  it('sends the changes to the route of the member, then answers the member', async () => {
    openTestSession();
    let sent: { path?: string; body?: unknown } = {};
    server.use(
      http.patch(apiUrl('/members/{user_id}'), async ({ request, params }) => {
        sent = { path: String(params.user_id), body: await request.clone().json() };
        return undefined;
      }),
    );

    const member = await updateMember({ userId: HUGO.id, changes: { requires_review: false } });

    expect(sent).toEqual({ path: HUGO.id, body: { requires_review: false } });
    expect(member).toMatchObject({ user_id: HUGO.id, requires_review: false });
  });

  it('throws the refusal of the API', async () => {
    openTestSession();

    await expect(updateMember({ userId: 'inconnu', changes: {} })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('inviteMember', () => {
  it('sends the invitation, then answers it', async () => {
    openTestSession();

    const sent = await inviteMember({
      email: 'lea@maisonlumen.fr',
      role: 'editor',
      requires_review: true,
    });

    expect(sent).toMatchObject({ email: 'lea@maisonlumen.fr', role: 'editor' });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.post(apiUrl('/invitations'), () => HttpResponse.error()));

    await expect(
      inviteMember({ email: 'lea@maisonlumen.fr', role: 'viewer', requires_review: false }),
    ).rejects.toBeInstanceOf(TypeError);
  });
});
