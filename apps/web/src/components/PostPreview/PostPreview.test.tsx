import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CAMILLE } from '../../mocks/posts/constants';
import { toMockPost } from '../../mocks/posts/utils';
import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import { findAxeViolations } from '../../test/axe';
import { createQueryWrapper } from '../../test/query';
import { openTestSession } from '../../test/session';
import { PostPreview } from './PostPreview';

/** « Portrait de verrier », given a thread of two messages, on X then LinkedIn. */
const POST = toMockPost({
  seed: {
    author: CAMILLE,
    changedAgoMs: 0,
    status: 'scheduled',
    scheduledAt: '2026-12-03T11:00:00Z',
    id: '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
    title: 'Portrait de verrier',
    body: 'Rencontre avec Paul, verrier chez Maison Lumen.',
    thread: ['Il nous parle de son métier.'],
    networks: ['x', 'linkedin'],
  },
  now: Date.parse('2026-12-03T08:00:00Z'),
});

/**
 * Renders the preview with a client of the queries.
 *
 * @param ui The preview.
 * @returns The render result.
 */
function renderPreview(ui: ReactElement) {
  return render(ui, { wrapper: createQueryWrapper() });
}

describe('PostPreview', () => {
  beforeEach(() => {
    openTestSession();
  });

  it('renders closed without props', () => {
    renderPreview(<PostPreview />);

    expect(screen.queryByRole('heading', { name: 'Aperçu' })).toBeNull();
  });

  it('shows the post on each of its accounts, in the order of the workspace', async () => {
    const { container } = renderPreview(
      <PostPreview
        open
        post={POST}
        date="2026-12-03"
        time="12:00"
        backLabel="Retour au calendrier"
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Aperçu' });
    const linkedin = await within(dialog).findByRole('region', { name: 'LinkedIn' });
    const x = within(dialog).getByRole('region', { name: 'X' });
    expect(within(dialog).getAllByRole('region')).toEqual([linkedin, x]);
    expect(within(x).getAllByText(/^Rencontre avec Paul/u).length).toBeGreaterThan(0);
    expect(
      within(x).getByText(
        'Le texte tient dans la limite de X. Le fil de 2 messages sera publié juste après.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Jeudi 3 décembre à 12 h 00 · 2 comptes')).toBeInTheDocument();
    expect(
      within(dialog)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Retour au calendrier', 'Ordinateur', 'Mobile']);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('goes back to the screen that opened it, under its label', async () => {
    const onClose = vi.fn();
    renderPreview(
      <PostPreview open post={POST} onClose={onClose} backLabel="Retour au calendrier" />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Retour au calendrier' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('goes back under the label of the editor without one', () => {
    renderPreview(<PostPreview open post={POST} />);

    expect(screen.getByRole('button', { name: 'Retour à l’édition' })).toBeInTheDocument();
  });

  it('shows no account when those of the workspace cannot be read', async () => {
    let reads = 0;
    server.use(
      http.get(apiUrl('/accounts'), () => {
        reads += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderPreview(<PostPreview open post={POST} />);

    await vi.waitFor(() => {
      expect(reads).toBeGreaterThan(0);
    });
    const dialog = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(within(dialog).queryAllByRole('region')).toEqual([]);
  });
});
