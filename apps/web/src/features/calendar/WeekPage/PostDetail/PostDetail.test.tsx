import { buttonRecipe } from '@fanal/ui';
import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry } from '../../types';
import { PostDetail, type PostDetailProps } from './PostDetail';

/** « Portrait de verrier », scheduled on 3 December at noon on LinkedIn. */
const PORTRAIT: CalendarEntry = {
  id: '3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin', 'x'],
};

/**
 * Renders the detail inside a router, so that its link works.
 *
 * @param props Props of the detail.
 * @returns The render result.
 */
function renderDetail(props: PostDetailProps = {}) {
  return renderWithRouter({ ui: <PostDetail {...props} />, path: '/calendrier' });
}

describe('PostDetail', () => {
  it('tells a week without a post', async () => {
    await renderDetail();

    expect(screen.getByText('Aucune publication cette semaine.')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('waits, busy, while the posts of the week load', async () => {
    const { container } = await renderDetail({ isUpdating: true });

    expect(screen.queryByText('Aucune publication cette semaine.')).toBeNull();
    expect(container.querySelector('aside')).toHaveAttribute('aria-busy', 'true');
  });

  it('has « Déplacer » after « Modifier » for a post that the user may move', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    await renderDetail({ entry: { ...PORTRAIT, canMove: true }, canEdit: true, onMove });

    const edit = screen.getByRole('link', { name: 'Modifier' });
    const move = screen.getByRole('button', { name: 'Déplacer' });
    expect(edit.nextElementSibling).toBe(move);
    await user.click(move);

    expect(onMove).toHaveBeenCalledOnce();
  });

  it('says why a post does not move, in place of « Déplacer »', async () => {
    await renderDetail({ entry: PORTRAIT, moveRefusal: 'Une publication déjà validée.' });

    expect(screen.getByText('Une publication déjà validée.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Déplacer' })).toBeNull();
  });

  it('has « Annuler la programmation » in place of « Modifier » next to the reason', async () => {
    const user = userEvent.setup();
    const onUnschedule = vi.fn();
    await renderDetail({
      entry: PORTRAIT,
      canEdit: true,
      canDuplicate: true,
      moveRefusal: 'Une publication déjà validée.',
      onUnschedule,
    });

    expect(screen.queryByRole('link', { name: 'Modifier' })).toBeNull();
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Annuler la programmation',
      'Voir l’aperçu',
      'Dupliquer',
    ]);
    for (const button of buttons) {
      expect(button).toHaveClass(buttonRecipe.classNames.variants.variant.secondary);
    }
    await user.click(screen.getByRole('button', { name: 'Annuler la programmation' }));

    expect(onUnschedule).toHaveBeenCalledOnce();
  });

  it('details the post of the CalendarWeek mockup', async () => {
    const { container } = await renderDetail({
      entry: PORTRAIT,
      author: 'Camille Roux',
      text: 'Rencontre avec Paul.\nIl nous parle de son métier.',
      canEdit: true,
    });

    const detail = screen.getByRole('complementary', { name: 'Portrait de verrier' });
    expect(within(detail).getByText('Programmée')).toBeInTheDocument();
    expect(within(detail).getByText('Par Camille Roux')).toBeInTheDocument();
    expect(within(detail).getByText('Jeudi 3 décembre à 12 h 00')).toBeInTheDocument();
    expect(
      within(detail)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['inLinkedIn', 'XX']);
    expect(within(detail).getByText(/^Rencontre avec Paul\./u)).toHaveTextContent(
      'Rencontre avec Paul. Il nous parle de son métier.',
    );
    expect(within(detail).getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/publier/3f0a1b2c-0008-4d5e-9f60-718293a4b5c6',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([undefined, '', ' '])('names an author %j « un ancien membre »', async (author) => {
    await renderDetail({ entry: PORTRAIT, author });

    expect(screen.getByText('Par un ancien membre')).toBeInTheDocument();
  });

  it('leaves out « Modifier », « Dupliquer », the missing text and networks', async () => {
    await renderDetail({ entry: { ...PORTRAIT, networks: [] }, text: '  ' });

    const detail = screen.getByRole('complementary', { name: 'Portrait de verrier' });
    expect(within(detail).queryByRole('link')).toBeNull();
    expect(
      within(detail)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Voir l’aperçu']);
    expect(within(detail).queryByRole('list')).toBeNull();
    expect(detail.querySelectorAll('p')).toHaveLength(1);
  });

  it('runs « Voir l’aperçu » and « Dupliquer », which waits while the copy saves', async () => {
    const user = userEvent.setup();
    const onPreview = vi.fn();
    const onDuplicate = vi.fn();
    const { rerender } = await renderDetail({
      entry: PORTRAIT,
      canEdit: true,
      canDuplicate: true,
      onPreview,
      onDuplicate,
    });

    const detail = screen.getByRole('complementary', { name: 'Portrait de verrier' });
    expect(
      within(detail)
        .getAllByRole('link')
        .concat(within(detail).getAllByRole('button'))
        .map((action) => action.textContent),
    ).toEqual(['Modifier', 'Voir l’aperçu', 'Dupliquer']);
    await user.click(screen.getByRole('button', { name: 'Voir l’aperçu' }));
    await user.click(screen.getByRole('button', { name: 'Dupliquer' }));
    expect(onPreview).toHaveBeenCalledTimes(1);
    expect(onDuplicate).toHaveBeenCalledTimes(1);

    rerender(<PostDetail entry={PORTRAIT} canDuplicate isDuplicating onDuplicate={onDuplicate} />);
    expect(screen.getByRole('button', { name: 'Dupliquer' })).toBeDisabled();
  });

  it('keeps its buttons harmless without their callbacks', async () => {
    const user = userEvent.setup();
    await renderDetail({ entry: PORTRAIT, canDuplicate: true });

    await user.click(screen.getByRole('button', { name: 'Voir l’aperçu' }));
    await user.click(screen.getByRole('button', { name: 'Dupliquer' }));

    expect(screen.getByRole('complementary', { name: 'Portrait de verrier' })).toBeInTheDocument();
  });
});
