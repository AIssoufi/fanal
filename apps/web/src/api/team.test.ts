import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { HUGO } from '../mocks/posts/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession, openViewerTestSession } from '../test/session';
import { DEMO_INVITATION } from '../mocks/team/constants';
import {
  acceptInvitation,
  invitationQueryOptions,
  inviteMember,
  listMembers,
  membersQueryOptions,
  readInvitation,
  requestEditorAccess,
  updateMember,
} from './team';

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

describe('readInvitation', () => {
  it('reads the invitation of a link without a session, nor its token', async () => {
    let authorization: string | null = 'unread';
    server.events.on('request:start', ({ request }) => {
      authorization = request.headers.get('Authorization');
    });

    const invitation = await readInvitation(DEMO_INVITATION.token);

    expect(invitation).toMatchObject({ email: 'lea@maisonlumen.fr', has_account: false });
    expect(authorization).toBeNull();
    server.events.removeAllListeners();
  });

  it('throws the 404 of a link that no longer works', async () => {
    await expect(readInvitation('mock-invitation-unknown')).rejects.toMatchObject({ status: 404 });
  });

  it('sends the token in the path, encoded', async () => {
    let path = '';
    server.use(
      http.get(apiUrl('/invitations/{token}'), ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json({}, { status: 404 });
      }),
    );

    await readInvitation('a/b c').catch(() => undefined);

    expect(path).toBe('/invitations/a%2Fb%20c');
  });
});

describe('invitationQueryOptions', () => {
  it('caches each invitation under its token, fresh for good', () => {
    const options = invitationQueryOptions('abc');

    expect(options.queryKey).toEqual(['invitation', 'abc']);
    expect(options.staleTime).toBe(Infinity);
  });
});

describe('acceptInvitation', () => {
  it('joins the workspace with a new account, and gives its session', async () => {
    const session = await acceptInvitation({
      token: DEMO_INVITATION.token,
      body: { name: 'Léa Moreau', password: 'Verrerie2026' },
    });

    expect(session.user.email).toBe('lea@maisonlumen.fr');
    expect(session.workspace.role).toBe('editor');
  });

  it('throws the refusal of the API', async () => {
    await expect(
      acceptInvitation({ token: DEMO_INVITATION.token, body: { password: 'Verrerie2026' } }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    server.use(http.post(apiUrl('/invitations/{token}/accept'), () => HttpResponse.error()));

    await expect(
      acceptInvitation({ token: DEMO_INVITATION.token, body: { password: 'x' } }),
    ).rejects.toBeInstanceOf(TypeError);
  });
});

describe('requestEditorAccess', () => {
  it('sends the request of a viewer, then answers the admin who receives it', async () => {
    await openViewerTestSession();

    await expect(requestEditorAccess()).resolves.toEqual({ admin_name: 'Camille Roux' });
  });

  it('throws the 409 of an admin, who needs no access', async () => {
    openTestSession();

    await expect(requestEditorAccess()).rejects.toMatchObject({ status: 409 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.post(apiUrl('/access-requests'), () => HttpResponse.error()));

    await expect(requestEditorAccess()).rejects.toBeInstanceOf(TypeError);
  });
});
