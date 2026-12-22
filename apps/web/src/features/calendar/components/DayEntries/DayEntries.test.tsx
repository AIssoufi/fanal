import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry } from '../../types';
import { DayEntries } from './DayEntries';

/** A published post and a failed one, without network. */
const ENTRIES: CalendarEntry[] = [
  {
    id: 'coulisses',
    date: '2026-12-01',
    time: '09:30',
    title: 'Coulisses de l’atelier',
    status: 'published',
    networks: ['facebook', 'linkedin'],
  },
  {
    id: 'echec',
    date: '2026-12-01',
    time: '17:00',
    title: 'Échec',
    status: 'failed',
    networks: [],
  },
];

describe('DayEntries', () => {
  it('lists each post, a link to its week, with its state and networks', async () => {
    const { container } = await renderWithRouter({ ui: <DayEntries entries={ENTRIES} /> });

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      '09:30Coulisses de l’atelierPubliée · Facebook, LinkedIn',
      '17:00ÉchecÉchec',
    ]);
    expect(links[1]).toHaveAttribute(
      'href',
      '/calendrier?vue=semaine&jour=2026-12-01&publication=echec',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each(['text', 'icon'] as const)(
    'moves a post that the user may move, by a button named after it (%s)',
    async (moveButton) => {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const entries = ENTRIES.map((entry) => ({ ...entry, canMove: entry.id === 'coulisses' }));
      const { container } = await renderWithRouter({
        ui: <DayEntries entries={entries} onMove={onMove} moveButton={moveButton} />,
      });

      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAccessibleName(/^Déplacer «\sCoulisses de l’atelier\s»$/u);
      await user.click(screen.getByRole('button'));

      expect(onMove).toHaveBeenCalledExactlyOnceWith('coulisses');
      expect(await findAxeViolations(container)).toEqual([]);
    },
  );

  it('has no « Déplacer » without a function to call', async () => {
    const entries = ENTRIES.map((entry) => ({ ...entry, canMove: true }));
    await renderWithRouter({ ui: <DayEntries entries={entries} /> });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([[undefined], [[]]])('renders nothing for the posts %j', async (entries) => {
    const { container } = await renderWithRouter({ ui: <DayEntries entries={entries} /> });

    expect(container).toBeEmptyDOMElement();
  });
});
