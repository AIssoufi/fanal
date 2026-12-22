import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry } from '../../types';
import { DayPanel } from './DayPanel';

/** Posts of Thursday 3 December, as in the TabletCalendar mockup, and a draft without network. */
const ENTRIES: CalendarEntry[] = [
  {
    id: 'portrait',
    date: '2026-12-03',
    time: '12:00',
    title: 'Portrait de verrier',
    status: 'scheduled',
    networks: ['linkedin'],
  },
  {
    id: 'idee',
    date: '2026-12-03',
    time: '18:00',
    title: 'Idée de fil',
    status: 'draft',
    networks: [],
  },
];

describe('DayPanel', () => {
  it('lists the posts of the day, each a link to its week', async () => {
    const { container } = await renderWithRouter({
      ui: <DayPanel title="Aujourd’hui, jeudi 3 décembre" entries={ENTRIES} />,
      path: '/calendrier',
    });

    const panel = screen.getByRole('heading', { level: 2, name: 'Aujourd’hui, jeudi 3 décembre' });
    const section = panel.closest('section');
    if (!section) {
      throw new Error('The panel is not a section.');
    }
    const links = within(section).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      '12:00Portrait de verrierProgrammée · LinkedIn',
      '18:00Idée de filBrouillon',
    ]);
    expect(links[0]).toHaveAttribute(
      'href',
      '/calendrier?vue=semaine&jour=2026-12-03&publication=portrait',
    );
    expect(within(section).queryByText('Rien de prévu ce jour-là.')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('writes « Déplacer » on the posts that the user may move, and focuses its title', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    const titleRef = createRef<HTMLHeadingElement>();
    const entries = ENTRIES.map((entry) => ({ ...entry, canMove: entry.id === 'portrait' }));
    await renderWithRouter({
      ui: (
        <DayPanel title="Jeudi 3 décembre" entries={entries} onMove={onMove} titleRef={titleRef} />
      ),
    });

    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Déplacer');
    await user.click(button);
    expect(onMove).toHaveBeenCalledExactlyOnceWith('portrait');

    titleRef.current?.focus();
    expect(screen.getByRole('heading', { name: 'Jeudi 3 décembre' })).toHaveFocus();
  });

  it('says that nothing is planned on a day without posts', async () => {
    await renderWithRouter({ ui: <DayPanel title="Lundi 7 décembre" entries={[]} /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Lundi 7 décembre' })).toBeInTheDocument();
    expect(screen.getByText('Rien de prévu ce jour-là.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders without props, without a title', async () => {
    await renderWithRouter({ ui: <DayPanel /> });

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Rien de prévu ce jour-là.')).toBeInTheDocument();
  });
});
