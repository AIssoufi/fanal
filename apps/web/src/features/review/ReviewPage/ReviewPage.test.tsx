import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { problemResponse } from '../../../mocks/auth/responses';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { MOCK_REVIEW_PROBLEMS } from '../../../mocks/reviews/constants';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openReviewedEditorTestSession, openTestSession } from '../../../test/session';

/** Time of the tests: Thursday 3 December 2026, 9:00 in Paris, as in the mockups. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** Id of "Nouvelles suspensions", which Hugo Martin submitted the day before. */
const PENDING_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review')?.id ?? '';

/** Id of a scheduled post of the mocks. */
const SCHEDULED_ID = MOCK_POST_SEEDS.find(({ status }) => status === 'scheduled')?.id ?? '';

/** Address of the Review screen of "Nouvelles suspensions". */
const PENDING_PATH = `/validation?publication=${PENDING_ID}`;

/**
 * Gives the events of the history, as they read.
 *
 * @returns The text of each event, the latest first.
 */
function historyLines(): (string | null)[] {
  const history = screen.getByRole('heading', { level: 2, name: 'Historique' }).closest('section');
  return within(history ?? document.body)
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ReviewPage', () => {
  it('shows the submitted post, its history and the decision, as the Review mockup', async () => {
    openTestSession();

    await renderApp({ path: PENDING_PATH });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, relire une publication');
    expect(within(screen.getByRole('main')).getByText('À valider')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Soumise par Hugo Martin hier à 09 h 00 · prévue le jeudi 10 décembre à 09 h 30',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Commentaire pour Hugo' })).toBeInTheDocument();
    expect(historyLines()).toEqual([
      'Hugo Martin a soumis la publication · hier 09 h 00',
      'Hugo Martin a créé le brouillon · hier 09 h 00',
    ]);
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('approves the post with a comment, then tells it', async () => {
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();

    await user.type(
      await screen.findByRole('textbox', { name: 'Commentaire pour Hugo' }),
      'Parfait.',
    );
    await user.click(screen.getByRole('button', { name: 'Valider et programmer' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Publication validée' }),
    ).toHaveFocus();
    expect(
      screen.getByText('Elle partira le jeudi 10 décembre à 09 h 30. Un e-mail prévient Hugo.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(historyLines()).toEqual([
        'Camille Roux a validé · à l’instant',
        'Hugo Martin a soumis la publication · hier 09 h 00',
        'Hugo Martin a créé le brouillon · hier 09 h 00',
      ]);
    });
    expect(screen.getByText('Programmée')).toBeInTheDocument();
  });

  it('asks for a comment, then sends the post back to its author', async () => {
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Demander des modifications' }));
    const comment = screen.getByRole('textbox', { name: 'Commentaire pour Hugo' });
    expect(comment).toHaveAccessibleDescription('Expliquez à Hugo ce qu’il faut changer.');
    await user.type(comment, 'Ajoutez le prix.');
    await user.click(screen.getByRole('button', { name: 'Demander des modifications' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Modifications demandées' }),
    ).toHaveFocus();
    await waitFor(() => {
      expect(historyLines()[0]).toBe('Camille Roux a demandé des modifications · à l’instant');
    });
  });

  it('cancels the decision of the admin, which puts the post back among those to review', async () => {
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Commentaire pour Hugo' }),
      'Parfait.',
    );
    await user.click(screen.getByRole('button', { name: 'Valider et programmer' }));

    await user.click(await screen.findByRole('button', { name: 'Annuler ma décision' }));

    expect(
      await screen.findByText('Décision annulée : la publication est de nouveau à valider.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Votre décision' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Commentaire pour Hugo' })).toHaveValue('');
    expect(within(screen.getByRole('main')).getByText('À valider')).toBeInTheDocument();
    await waitFor(() => {
      expect(historyLines()).toEqual([
        'Hugo Martin a soumis la publication · hier 09 h 00',
        'Hugo Martin a créé le brouillon · hier 09 h 00',
      ]);
    });
    expect(await findAxeViolations(screen.getByRole('main'))).toEqual([]);
  });

  it('offers to cancel the decision again when the screen opens anew', async () => {
    openTestSession();
    const { history } = await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Commentaire pour Hugo' }),
      'Parfait.',
    );
    await user.click(screen.getByRole('button', { name: 'Valider et programmer' }));
    await screen.findByRole('button', { name: 'Annuler ma décision' });

    act(() => {
      history.push('/brouillons');
    });
    await screen.findByRole('heading', { level: 1, name: 'Brouillons' });
    act(() => {
      history.push(PENDING_PATH);
    });

    const cancel = await screen.findByRole('button', { name: 'Annuler ma décision' });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Publication validée' }),
    ).not.toHaveFocus();
    await user.click(cancel);

    expect(
      await screen.findByText('Décision annulée : la publication est de nouveau à valider.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Commentaire pour Hugo' })).toHaveValue('');
  });

  it('tells that it is too late once the author took the post back', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/cancel-decision'), () =>
        problemResponse({ problem: MOCK_REVIEW_PROBLEMS.decisionNotCancellable }),
      ),
    );
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Commentaire pour Hugo' }),
      'Ajoutez le prix.',
    );
    await user.click(screen.getByRole('button', { name: 'Demander des modifications' }));

    await user.click(await screen.findByRole('button', { name: 'Annuler ma décision' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop tard pour annulerHugo Martin a déjà repris la publication. Votre décision ne peut plus être annulée.',
    );
    expect(screen.getByRole('link', { name: 'Retour au tableau de bord' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Annuler ma décision' })).toBeNull();
  });

  it('offers to try again when the cancellation cannot reach the API', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/cancel-decision'), () => HttpResponse.error(), {
        once: true,
      }),
    );
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Valider et programmer' }));

    await user.click(await screen.findByRole('button', { name: 'Annuler ma décision' }));

    expect(
      await screen.findByText('Impossible d’annuler la décision. Réessayez dans un instant.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Publication validée' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Votre décision' })).toHaveFocus();
  });

  it('tells a post that another admin decided first', async () => {
    server.use(
      http.post(apiUrl('/posts/{post_id}/approve'), () =>
        problemResponse({ problem: MOCK_REVIEW_PROBLEMS.postNotPendingReview }),
      ),
    );
    openTestSession();
    await renderApp({ path: PENDING_PATH });

    await userEvent.click(await screen.findByRole('button', { name: 'Valider et programmer' }));

    expect(
      await screen.findByText(
        'Cette publication a déjà reçu une décision. Rechargez la page pour la voir.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Publication validée' })).toBeNull();
  });

  it('opens the full preview of the post, then goes back to the review', async () => {
    openTestSession();
    await renderApp({ path: PENDING_PATH });
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Voir l’aperçu par réseau' }));
    const preview = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(within(preview).getByText('Jeudi 10 décembre à 09 h 30 · 3 comptes')).toBeVisible();
    await user.click(
      within(preview).getByRole('button', { name: 'Retour aux publications à valider' }),
    );

    expect(screen.queryByRole('dialog', { name: 'Aperçu' })).toBeNull();
  });

  it('shows the post and its history without the decision to an editor', async () => {
    await openReviewedEditorTestSession();

    await renderApp({ path: PENDING_PATH });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nouvelles suspensions' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Votre décision' })).toBeNull();
    expect(historyLines()).toHaveLength(2);
  });

  it('shows no decision on a post that waits for none', async () => {
    openTestSession();

    await renderApp({ path: `/validation?publication=${SCHEDULED_ID}` });

    expect(await screen.findByText('Programmée')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Votre décision' })).toBeNull();
  });

  it('shows the not found page for a post that does not exist', async () => {
    openTestSession();

    await renderApp({ path: '/validation?publication=00000000-0000-4000-8000-000000000000' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cette page n’existe pas' }),
    ).toBeVisible();
  });

  it('shows the posts to review without a post, or with anything but its id', async () => {
    openTestSession();

    await renderApp({ path: '/validation?publication=inconnu' });

    expect(screen.getByRole('heading', { level: 1, name: 'Publications à valider' })).toBeVisible();
  });
});
