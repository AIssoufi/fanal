import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { CalendarHeader, type CalendarHeaderProps } from './CalendarHeader';

/**
 * Renders the header inside a router, so that its link works.
 *
 * @param props Props of the header.
 * @returns The render result.
 */
function renderHeader(props: CalendarHeaderProps = {}) {
  return renderWithRouter({ ui: <CalendarHeader {...props} />, path: '/calendrier' });
}

describe('CalendarHeader', () => {
  it('names the arrows of the month, without « Nouvelle publication », by default', async () => {
    await renderHeader();

    expect(screen.getByText('Planification')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('');
    expect(screen.getByRole('button', { name: 'Mois précédent' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mois suivant' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mois' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('link', { name: 'Nouvelle publication' })).toBeNull();
  });

  it('names the arrows of the week, and its switch', async () => {
    const { container } = await renderHeader({
      title: 'Semaine du 30 novembre',
      view: 'semaine',
      canWrite: true,
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Semaine du 30 novembre' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine précédente' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toHaveAttribute(
      'href',
      '/publier',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells each button pressed', async () => {
    const user = userEvent.setup();
    const handlers = {
      onPrevious: vi.fn(),
      onToday: vi.fn(),
      onNext: vi.fn(),
      onViewChange: vi.fn(),
    };
    await renderHeader(handlers);

    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    await user.click(screen.getByRole('button', { name: 'Aujourd’hui' }));
    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));
    await user.click(screen.getByRole('button', { name: 'Semaine' }));

    expect(handlers.onPrevious).toHaveBeenCalledOnce();
    expect(handlers.onToday).toHaveBeenCalledOnce();
    expect(handlers.onNext).toHaveBeenCalledOnce();
    expect(handlers.onViewChange).toHaveBeenCalledExactlyOnceWith('semaine');
  });
  it('keeps the title, the arrows and « Nouvelle publication » in the short form of a tablet', async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    await renderHeader({ title: 'Décembre 2026', canWrite: true, isCompact: true, onNext });

    expect(screen.getByRole('heading', { level: 1, name: 'Décembre 2026' })).toBeInTheDocument();
    expect(screen.queryByText('Planification')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Aujourd’hui' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Vue du calendrier' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mois' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Mois précédent' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nouvelle publication' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));
    expect(onNext).toHaveBeenCalledOnce();
  });
});
