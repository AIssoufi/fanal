import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MEMBERS_QUERY_KEY, PROBLEM_TYPE_BASE } from '../../../../api/constants';
import { sessionStore } from '../../../../api/session/store';
import type { MemberListResponse, MemberResponse, Role } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { DEMO_ACCOUNT } from '../../../../mocks/auth/constants';
import { HUGO } from '../../../../mocks/posts/constants';
import { server } from '../../../../mocks/server';
import { mockTeamState } from '../../../../mocks/team/state';
import { toMemberResponse } from '../../../../mocks/team/utils';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import {
  openDemoAdminTestSession,
  openTestSession,
  signInWithMocks,
} from '../../../../test/session';
import { useMemberRole } from './useMemberRole';

/** Sentence of the API that refuses to change a member to the shared account of the demo. */
const DEMO_REFUSAL =
  'Compte de démonstration partagé : les rôles ne se changent pas. Rien n’est changé.';

/** Parameters of {@link RoleButtons}. */
interface RoleButtonsProps {
  /** Member whose role the buttons change. */
  member: MemberResponse;
  /** Whether the member is the signed-in user. */
  isSelf?: boolean;
}

/** Buttons that give a member each role with the hook, and its state in text. */
function RoleButtons({ member, isSelf = false }: RoleButtonsProps) {
  const { changeRole, savingUserIds, lastAdminUserId } = useMemberRole();
  const roles: Role[] = ['admin', 'editor', 'viewer'];
  return (
    <>
      {roles.map((role) => (
        <button
          key={role}
          type="button"
          onClick={() => {
            changeRole({ member, role, isSelf });
          }}
        >
          {role}
        </button>
      ))}
      <p>{`saving: ${[...savingUserIds].join(',')}`}</p>
      <p>{`last admin: ${lastAdminUserId ?? ''}`}</p>
    </>
  );
}

/**
 * Reads the team of the mocks as the API answers it.
 *
 * @returns The team.
 */
function readMockTeam(): MemberListResponse {
  return { items: mockTeamState.members.map(toMemberResponse) };
}

/**
 * Renders the buttons inside the toasts of the app, with the team of the mocks in the cache.
 *
 * @param props The member and whether it is the signed-in user.
 * @returns The client of the data layer.
 */
function renderButtons(props: RoleButtonsProps) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(MEMBERS_QUERY_KEY, readMockTeam());
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RoleButtons {...props} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

/**
 * Reads a member in the team of the cache.
 *
 * @param params The client of the data layer and the id of the member.
 * @returns The member, or `undefined` when the team does not hold them.
 */
function memberIn({
  queryClient,
  userId,
}: {
  queryClient: ReturnType<typeof createTestQueryClient>;
  userId: string;
}) {
  const team = queryClient.getQueryData<MemberListResponse>(MEMBERS_QUERY_KEY);
  return team?.items.find(({ user_id: id }) => id === userId);
}

/**
 * Finds a member of the team of the mocks.
 *
 * @param userId Id of the member.
 * @returns The member, as the API answers it.
 */
function mockMember(userId: string): MemberResponse {
  const member = readMockTeam().items.find(({ user_id: id }) => id === userId);
  if (!member) {
    throw new Error(`The mocks lack the member ${userId}.`);
  }
  return member;
}

describe('useMemberRole', () => {
  it('keeps the choice while the API answers, then its answer and a toast', async () => {
    openTestSession();
    const queryClient = renderButtons({ member: mockMember(HUGO.id) });
    let release: () => void = () => undefined;
    server.use(
      http.patch(apiUrl('/members/{user_id}'), async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return undefined;
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'viewer' }));

    expect(await screen.findByText(`saving: ${HUGO.id}`)).toBeInTheDocument();
    expect(memberIn({ queryClient, userId: HUGO.id })?.role).toBe('viewer');
    release();
    expect(
      await screen.findByText('Hugo Martin est maintenant lecteur. Un e-mail l’en informe.'),
    ).toBeInTheDocument();
    expect(screen.getByText('saving:')).toBeInTheDocument();
    // The API drops the review of a viewer.
    expect(memberIn({ queryClient, userId: HUGO.id })).toMatchObject({
      role: 'viewer',
      requires_review: false,
    });
  });

  it('puts the role back and offers to try again when the change fails', async () => {
    openTestSession();
    const queryClient = renderButtons({ member: mockMember(HUGO.id) });
    server.use(http.patch(apiUrl('/members/{user_id}'), () => HttpResponse.error()));

    await userEvent.click(screen.getByRole('button', { name: 'admin' }));

    expect(
      await screen.findByText('Le rôle de Hugo Martin n’a pas pu être changé.'),
    ).toBeInTheDocument();
    expect(memberIn({ queryClient, userId: HUGO.id })?.role).toBe('editor');
    expect(screen.getByText('saving:')).toBeInTheDocument();

    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(memberIn({ queryClient, userId: HUGO.id })?.role).toBe('admin');
    });
  });

  it('puts the role back on a server error too', async () => {
    openTestSession();
    const queryClient = renderButtons({ member: mockMember(HUGO.id) });
    server.use(
      http.patch(apiUrl('/members/{user_id}'), () => HttpResponse.json({}, { status: 503 })),
    );

    await userEvent.click(screen.getByRole('button', { name: 'viewer' }));

    expect(
      await screen.findByText('Le rôle de Hugo Martin n’a pas pu être changé.'),
    ).toBeInTheDocument();
    expect(memberIn({ queryClient, userId: HUGO.id })?.role).toBe('editor');
  });

  it('tells the row of the last admin, without a toast, until the next change', async () => {
    openTestSession();
    const queryClient = renderButtons({ member: mockMember(DEMO_ACCOUNT.id) });
    server.use(
      http.patch(apiUrl('/members/{user_id}'), () =>
        HttpResponse.json(
          { type: `${PROBLEM_TYPE_BASE}last-admin`, title: 'Last admin', status: 409 },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'editor' }));

    expect(await screen.findByText(`last admin: ${DEMO_ACCOUNT.id}`)).toBeInTheDocument();
    expect(memberIn({ queryClient, userId: DEMO_ACCOUNT.id })?.role).toBe('admin');
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();

    server.use(http.patch(apiUrl('/members/{user_id}'), () => HttpResponse.error()));
    await userEvent.click(screen.getByRole('button', { name: 'viewer' }));

    expect(
      await screen.findByText('Le rôle de Camille Roux n’a pas pu être changé.'),
    ).toBeInTheDocument();
    expect(screen.getByText('last admin:')).toBeInTheDocument();
  });

  it('renews the session of an admin who leaves their role, without a toast', async () => {
    await signInWithMocks();
    const hugo = mockTeamState.members.find(({ user_id: id }) => id === HUGO.id);
    if (hugo) {
      hugo.role = 'admin';
    }
    const queryClient = renderButtons({ member: mockMember(DEMO_ACCOUNT.id), isSelf: true });

    await userEvent.click(screen.getByRole('button', { name: 'editor' }));

    await waitFor(() => {
      expect(sessionStore.getState().session?.workspace.role).toBe('editor');
    });
    expect(memberIn({ queryClient, userId: DEMO_ACCOUNT.id })?.role).toBe('editor');
    await waitFor(() => {
      expect(screen.getByText('saving:')).toBeInTheDocument();
    });
    expect(screen.queryByText(/est maintenant/u)).toBeNull();
    expect(await screen.findByText('Vous êtes maintenant rédacteur.')).toBeInTheDocument();
  });

  it('changes nothing in an empty cache', async () => {
    openTestSession();
    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RoleButtons member={mockMember(HUGO.id)} />
        </ToastProvider>
      </QueryClientProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'viewer' }));

    await waitFor(() => {
      expect(mockTeamState.members[1]?.role).toBe('viewer');
    });
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
  });

  it('puts the role back and tells why the demo refuses the change', async () => {
    await openDemoAdminTestSession();
    const queryClient = renderButtons({ member: mockMember(HUGO.id) });

    await userEvent.click(screen.getByRole('button', { name: 'viewer' }));

    expect(await screen.findByText(DEMO_REFUSAL)).toBeInTheDocument();
    expect(memberIn({ queryClient, userId: HUGO.id })).toEqual(mockMember(HUGO.id));
    expect(mockMember(HUGO.id).role).toBe('editor');
    expect(queryClient.getQueryState(MEMBERS_QUERY_KEY)?.isInvalidated).toBe(true);
    expect(screen.getByText('last admin:')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
  });
});
