import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MEMBERS_QUERY_KEY } from '../../../../api/constants';
import type { MemberListResponse } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { HUGO } from '../../../../mocks/posts/constants';
import { server } from '../../../../mocks/server';
import { mockTeamState } from '../../../../mocks/team/state';
import { toMemberResponse } from '../../../../mocks/team/utils';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { openDemoAdminTestSession, openTestSession } from '../../../../test/session';
import { useMemberReview } from './useMemberReview';

/** Message of a review that the API did not change. */
const FAILED_MESSAGE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/** Sentence of the API that refuses to change a member to the shared account of the demo. */
const DEMO_REFUSAL =
  'Compte de démonstration partagé : les rôles ne se changent pas. Rien n’est changé.';

/** Button that lifts the review of Hugo Martin with the hook. */
function LiftButton() {
  const { changeReview } = useMemberReview();
  return (
    <button
      type="button"
      onClick={() => {
        changeReview({ userId: HUGO.id, requiresReview: false });
      }}
    >
      Lever
    </button>
  );
}

/**
 * Renders the button inside the toasts of the app, with the team of the Accounts mockup in the
 * cache.
 *
 * @returns The client of the data layer.
 */
async function renderButton() {
  openTestSession();
  const queryClient = createTestQueryClient();
  const team: MemberListResponse = { items: mockTeamState.members.map(toMemberResponse) };
  queryClient.setQueryData(MEMBERS_QUERY_KEY, team);
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <LiftButton />
      </ToastProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole('button', { name: 'Lever' });
  return queryClient;
}

/**
 * Reads the review of Hugo Martin in the cache.
 *
 * @param queryClient Client of the data layer.
 * @returns His review, or `undefined` when the team is not there.
 */
function hugoReviewIn(queryClient: ReturnType<typeof createTestQueryClient>) {
  const team = queryClient.getQueryData<MemberListResponse>(MEMBERS_QUERY_KEY);
  return team?.items.find(({ user_id: userId }) => userId === HUGO.id)?.requires_review;
}

describe('useMemberReview', () => {
  it('changes the review in the cache at once, then keeps the answer of the API', async () => {
    const queryClient = await renderButton();
    let release: () => void = () => undefined;
    server.use(
      http.patch(apiUrl('/members/{user_id}'), async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return undefined;
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Lever' }));

    await waitFor(() => {
      expect(hugoReviewIn(queryClient)).toBe(false);
    });
    release();
    await waitFor(() => {
      expect(mockTeamState.members[1]?.requires_review).toBe(false);
    });
    expect(hugoReviewIn(queryClient)).toBe(false);
  });

  it('puts the box back and offers to try again when the change fails', async () => {
    const queryClient = await renderButton();
    server.use(http.patch(apiUrl('/members/{user_id}'), () => HttpResponse.error()));

    await userEvent.click(screen.getByRole('button', { name: 'Lever' }));

    expect(await screen.findByText(FAILED_MESSAGE)).toBeInTheDocument();
    expect(hugoReviewIn(queryClient)).toBe(true);

    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(hugoReviewIn(queryClient)).toBe(false);
    });
    expect(mockTeamState.members[1]?.requires_review).toBe(false);
  });

  it('changes nothing in an empty cache', async () => {
    openTestSession();
    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <LiftButton />
        </ToastProvider>
      </QueryClientProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Lever' }));

    await waitFor(() => {
      expect(mockTeamState.members[1]?.requires_review).toBe(false);
    });
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
  });

  it('puts the box back and tells why the demo refuses the change', async () => {
    const queryClient = await renderButton();
    await openDemoAdminTestSession();

    await userEvent.click(screen.getByRole('button', { name: 'Lever' }));

    expect(await screen.findByText(DEMO_REFUSAL)).toBeInTheDocument();
    expect(hugoReviewIn(queryClient)).toBe(true);
    expect(mockTeamState.members[1]?.requires_review).toBe(true);
    expect(queryClient.getQueryState(MEMBERS_QUERY_KEY)?.isInvalidated).toBe(true);
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
  });
});
