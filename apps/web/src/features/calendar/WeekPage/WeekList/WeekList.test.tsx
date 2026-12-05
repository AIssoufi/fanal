import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry, WeekDay } from '../../types';
import { groupEntriesByDay } from '../../utils/entries';
import { getWeekDays } from '../../utils/week';
import { WeekList } from './WeekList';

/** Week of Monday 30 November 2026. */
const DAYS: WeekDay[] = getWeekDays('2026-12-03');

/** Two posts on Tuesday and one on Thursday, the day of the tests. */
const ENTRIES: CalendarEntry[] = [
  {
    id: 'coulisses',
    date: '2026-12-01',
    time: '09:30',
    title: 'Coulisses de l’atelier',
    status: 'published',
    networks: ['facebook'],
  },
  {
    id: 'echec',
    date: '2026-12-01',
    time: '17:00',
    title: 'Échec',
    status: 'failed',
    networks: [],
  },
  {
    id: 'portrait',
    date: '2026-12-03',
    time: '12:00',
    title: 'Portrait de verrier',
    status: 'scheduled',
    networks: ['linkedin'],
  },
];

describe('WeekList', () => {
  it('lists the days that have posts, each with its posts', async () => {
    const { container } = await renderWithRouter({
      ui: <WeekList days={DAYS} entriesByDay={groupEntriesByDay(ENTRIES)} today="2026-12-03" />,
    });

    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual(['Mardi 1er décembre', 'Aujourd’hui, jeudi 3 décembre']);
    const tuesday = screen.getByRole('region', { name: 'Mardi 1er décembre' });
    expect(within(tuesday).getAllByRole('link')).toHaveLength(2);
    const today = screen.getByRole('region', { name: 'Aujourd’hui, jeudi 3 décembre' });
    expect(within(today).getByRole('link')).toHaveAttribute(
      'href',
      '/calendrier?vue=semaine&jour=2026-12-03&publication=portrait',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('says that the posts of another week are on their way', async () => {
    const { container } = await renderWithRouter({
      ui: <WeekList days={DAYS} entriesByDay={groupEntriesByDay(ENTRIES)} isUpdating />,
    });

    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('heading', { name: 'Jeudi 3 décembre' })).toBeInTheDocument();
  });

  it('renders nothing for a week without posts', async () => {
    const { container } = await renderWithRouter({
      ui: <WeekList days={DAYS} entriesByDay={new Map([['2026-12-02', []]])} />,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without props', async () => {
    const { container } = await renderWithRouter({ ui: <WeekList /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves out the posts of a day outside the week', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <WeekList
          days={DAYS}
          entriesByDay={groupEntriesByDay([{ ...ENTRIES[0], date: '2026-12-10' } as CalendarEntry])}
        />
      ),
    });

    expect(container).toBeEmptyDOMElement();
  });
});
