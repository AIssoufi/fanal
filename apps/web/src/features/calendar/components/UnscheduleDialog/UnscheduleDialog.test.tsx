import { buttonRecipe } from '@fanal/ui';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { UnscheduleDialog } from './UnscheduleDialog';

/** Thursday 3 December 2026, 9 h in Paris. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Route of the action in the mocks. */
const UNSCHEDULE_ROUTE = apiUrl('/posts/{post_id}/unschedule');

/** Names of the two buttons. */
const KEEP = 'Garder la programmation';
const CONFIRM = 'Annuler la programmation';

/** Notice of a failure to try again. */
const FAILURE = 'Impossible d’annuler la programmation. Réessayez dans un instant.';

/**
 * Opens the dialog on « Portrait de verrier », with the toasts of the app.
 *
 * @param change What differs from the post of the mocks.
 * @returns The functions called by the dialog, the user and the render result.
 */
async function openDialog(change: Partial<PostResponse> = {}) {
  const seed = MOCK_POST_SEEDS.find(({ title }) => title === 'Portrait de verrier');
  if (!seed) {
    throw new Error('No « Portrait de verrier ».');
  }
  const post = { ...toMockPost({ seed, now: NOW.getTime() }), ...change };
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onUnscheduled = vi.fn<(post: PostResponse) => void>();
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <UnscheduleDialog
          opening={{ id: 1, post, isOpen: true }}
          onClose={onClose}
          onUnscheduled={onUnscheduled}
        />
      </ToastProvider>
    ),
    path: '/calendrier',
  });
  return { user, onClose, onUnscheduled, ...view };
}

describe('UnscheduleDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing before its first opening', async () => {
    const { container } = await renderWithRouter({ ui: <UnscheduleDialog /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('asks to confirm with the texts of the decision, the safe choice first', async () => {
    await openDialog();

    const dialog = screen.getByRole('alertdialog', { name: /^Annuler la programmation\s\?$/u });
    expect(dialog).toHaveAccessibleDescription(
      /^«\sPortrait de verrier\s» ne partira pas le jeudi 3\sdécembre à 12\sh\s00 et reviendra dans les brouillons\. Pour la programmer de nouveau, vous devrez la soumettre pour validation\.$/u,
    );
    expect(
      within(dialog)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([KEEP, CONFIRM]);
    const { danger, secondary } = buttonRecipe.classNames.variants.variant;
    expect(screen.getByRole('button', { name: KEEP })).toHaveClass(secondary);
    expect(screen.getByRole('button', { name: CONFIRM })).toHaveClass(danger);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('tells that a daily series stops, and names a post without title', async () => {
    await openDialog({ title: null, repeat_rule: 'daily' });

    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
      /^Cette publication ne partira pas .* Les suivantes ne partiront pas non plus\.$/u,
    );
  });

  it('keeps the post without any request', async () => {
    const onRequest = vi.fn();
    server.use(http.post(UNSCHEDULE_ROUTE, onRequest));
    const { user, onClose, onUnscheduled } = await openDialog();

    await user.click(screen.getByRole('button', { name: KEEP }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onUnscheduled).not.toHaveBeenCalled();
    expect(onRequest).not.toHaveBeenCalled();
  });

  it('waits for the request, then gives the draft with its toast, without action', async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.post(UNSCHEDULE_ROUTE, async () => {
        await answered;
        return undefined;
      }),
    );
    const { user, onClose, onUnscheduled } = await openDialog();

    await user.click(screen.getByRole('button', { name: CONFIRM }));

    expect(screen.getByRole('button', { name: KEEP })).toBeDisabled();
    expect(screen.getByRole('button', { name: CONFIRM })).toBeDisabled();
    answer();
    await waitFor(() => {
      expect(onUnscheduled).toHaveBeenCalledOnce();
    });
    expect(onUnscheduled.mock.lastCall?.[0]).toMatchObject({ status: 'draft' });
    expect(onClose).toHaveBeenCalledOnce();
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent(
      'Programmation annulée. La publication est dans les brouillons, à la même date.',
    );
    expect(within(toast).queryByRole('button', { name: 'Annuler' })).toBeNull();
  });

  it('closes with an error toast once the post is gone', async () => {
    server.use(http.post(UNSCHEDULE_ROUTE, () => HttpResponse.json({}, { status: 409 })));
    const { user, onClose, onUnscheduled } = await openDialog();

    await user.click(screen.getByRole('button', { name: CONFIRM }));

    expect(
      await screen.findByText(
        'Trop tard pour annuler : la publication est en cours d’envoi ou déjà partie.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
    expect(onUnscheduled).not.toHaveBeenCalled();
    expect(screen.queryByText(FAILURE)).toBeNull();
  });

  it('stays open with its notice after another failure, then tries again', async () => {
    server.use(
      http.post(UNSCHEDULE_ROUTE, () => HttpResponse.json({}, { status: 503 }), { once: true }),
    );
    const { user, onClose, onUnscheduled } = await openDialog();

    await user.click(screen.getByRole('button', { name: CONFIRM }));

    expect(await screen.findByRole('alert')).toHaveTextContent(FAILURE);
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: CONFIRM }));

    await waitFor(() => {
      expect(onUnscheduled).toHaveBeenCalledOnce();
    });
    expect(screen.queryByText(FAILURE)).toBeNull();
  });
});
