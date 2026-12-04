import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { postQueryOptions } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { CAMILLE } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { useDuplicatePost } from './useDuplicatePost';

/** « Coulisses de l’atelier », published on Facebook and LinkedIn on 1 December. */
const POST = toMockPost({
  seed: {
    id: '3f0a1b2c-0007-4d5e-9f60-718293a4b5c6',
    author: CAMILLE,
    changedAgoMs: 0,
    title: 'Coulisses de l’atelier',
    body: 'Une journée à l’atelier.',
    thread: [],
    status: 'published',
    networks: ['facebook', 'linkedin'],
    scheduledAt: '2026-12-01T08:30:00Z',
  },
  now: Date.parse('2026-12-03T08:00:00Z'),
});

/** Button that copies the post with the hook, and waits while it does. */
function DuplicateButton() {
  const { duplicate, isDuplicating } = useDuplicatePost();
  return (
    <button
      type="button"
      disabled={isDuplicating}
      onClick={() => {
        duplicate(POST);
      }}
    >
      Dupliquer
    </button>
  );
}

/**
 * Renders the button on the calendar, inside the toasts of the app.
 *
 * @returns The render result with the router, and the client of the data layer.
 */
async function renderButton() {
  const queryClient = createTestQueryClient();
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <DuplicateButton />
      </ToastProvider>
    ),
    path: '/calendrier?vue=semaine',
    queryClient,
  });
  return { ...view, queryClient };
}

describe('useDuplicatePost', () => {
  beforeEach(() => {
    openTestSession();
  });

  it('saves a copy as a new draft, without its date, then opens it in the editor', async () => {
    const user = userEvent.setup();
    const sent: unknown[] = [];
    server.use(
      http.post(apiUrl('/posts'), async ({ request }) => {
        sent.push(await request.clone().json());
        return undefined;
      }),
    );
    const { router, queryClient } = await renderButton();

    await user.click(screen.getByRole('button', { name: 'Dupliquer' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/publier\/[0-9a-f-]{36}$/u);
    });
    expect(sent).toEqual([
      {
        title: 'Coulisses de l’atelier',
        body: 'Une journée à l’atelier.',
        thread: [],
        account_ids: [MOCK_SOCIAL_ACCOUNTS.facebook, MOCK_SOCIAL_ACCOUNTS.linkedin],
        media_ids: [],
      },
    ]);
    const copyId = router.state.location.pathname.split('/').at(-1) ?? '';
    expect(copyId).not.toBe(POST.id);
    const copy = queryClient.getQueryData<PostResponse>(postQueryOptions(copyId).queryKey);
    expect(copy).toMatchObject({
      id: copyId,
      title: 'Coulisses de l’atelier',
      status: 'draft',
      scheduled_at: null,
    });
  });

  it('waits while the copy saves', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(apiUrl('/posts'), async () => {
        await gate;
        return undefined;
      }),
    );
    const { router } = await renderButton();

    await user.click(screen.getByRole('button', { name: 'Dupliquer' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Dupliquer' })).toBeDisabled();
    });
    release();
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/publier\//u);
    });
  });

  it('tells a copy that cannot be saved, stays on the calendar, then tries again', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.post(apiUrl('/posts'), () => new HttpResponse(null, { status: 500 }), { once: true }),
    );
    const { router } = await renderButton();

    await user.click(screen.getByRole('button', { name: 'Dupliquer' }));

    expect(await screen.findByText('Impossible d’enregistrer le brouillon.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/calendrier');
    expect(screen.getByRole('button', { name: 'Dupliquer' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/publier\/[0-9a-f-]{36}$/u);
    });
  });
});
