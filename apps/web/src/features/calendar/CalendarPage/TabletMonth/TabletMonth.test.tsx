import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import type { CalendarEntry } from '../../types';
import { getMonthGrid } from '../../utils/month';
import { TabletMonth } from './TabletMonth';
import { closedCell, refusedCell, targetCell } from './TabletMonth.css';

/** Days of December 2026, from Monday 30 November to Sunday 3 January. */
const DECEMBER = getMonthGrid('2026-12-03');

/** Posts of Thursday 3 December, as in the TabletCalendar mockup. */
const THURSDAY: CalendarEntry[] = [
  {
    id: 'portrait',
    date: '2026-12-03',
    time: '12:00',
    title: 'Portrait de verrier',
    status: 'scheduled',
    networks: ['linkedin'],
  },
  {
    id: 'soufflage',
    date: '2026-12-03',
    time: '18:00',
    title: 'Soufflage en direct',
    status: 'draft',
    networks: ['tiktok'],
  },
];

describe('TabletMonth', () => {
  it('draws each day of the month as a button, today and the day chosen', async () => {
    const { container } = render(
      <TabletMonth
        days={DECEMBER}
        entriesByDay={new Map([['2026-12-03', THURSDAY]])}
        today="2026-12-03"
        selected="2026-12-05"
      />,
    );

    const grid = screen.getByRole('region', { name: 'Calendrier du mois' });
    expect(within(grid).getAllByRole('listitem')).toHaveLength(31);
    const days = within(grid).getAllByRole('button');
    expect(days).toHaveLength(31);
    expect(days[0]).toHaveAccessibleName(/^mardi 1er décembre/u);
    const today = within(grid).getByRole('button', { name: /^jeudi 3 décembre/u });
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveAttribute('aria-pressed', 'false');
    expect(today).toHaveTextContent('12:00');
    expect(today).toHaveTextContent('Portrait de verrier');
    expect(today).toHaveTextContent('Soufflage en direct');
    const chosen = within(grid).getByRole('button', { name: /^samedi 5 décembre/u });
    expect(chosen).toHaveAttribute('aria-pressed', 'true');
    expect(chosen).not.toHaveAttribute('aria-current');
    expect(chosen).toHaveAccessibleName('samedi 5 décembre');
    expect(today).toHaveAccessibleName(
      /^jeudi 3 décembre\s*12:00\s*· Programmée\s*Portrait de verrier.*Soufflage en direct$/u,
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('draws the days around the month apart, hidden and not to choose', () => {
    const { container } = render(<TabletMonth days={DECEMBER} />);

    const hidden = container.querySelectorAll('li[aria-hidden="true"]');
    expect(Array.from(hidden, (day) => day.textContent)).toEqual(['30', '1', '2', '3']);
    expect(container.querySelectorAll('li[aria-hidden="true"] button')).toHaveLength(0);
  });

  it.each([
    [
      'the time kept',
      { kind: 'open', date: '2026-12-08', time: '18:00' },
      { text: '18:00', look: targetCell },
    ],
    [
      'the reason of a past day',
      { kind: 'refused', date: '2026-12-02', reason: 'pastDay' },
      { text: 'Jour passé', look: refusedCell },
    ],
    [
      'the reason of a day of another month',
      { kind: 'refused', date: '2027-01-02', reason: 'otherMonth' },
      { text: 'Autre mois', look: refusedCell },
    ],
  ] as const)('shows %s on the day under the post held', (_name, dropDay, { text, look }) => {
    const { container } = render(
      <TabletMonth days={DECEMBER} today="2026-12-03" heldDate="2026-12-03" dropDay={dropDay} />,
    );

    const day = container.querySelector(`[data-drop-day="${dropDay.date}"]`);

    expect(day).toHaveTextContent(text);
    expect(day).toHaveClass(look);
    expect(container.querySelectorAll(`.${look}`)).toHaveLength(1);
  });

  it('dims the days that do not take the post held, and none without one', () => {
    const { container, rerender } = render(<TabletMonth days={DECEMBER} today="2026-12-03" />);
    expect(container.querySelectorAll(`.${closedCell}`)).toHaveLength(0);

    rerender(<TabletMonth days={DECEMBER} today="2026-12-03" heldDate="2026-12-02" />);

    // 30 November and 1 December, then 1 to 3 January; not the day of the post.
    expect(container.querySelectorAll(`.${closedCell}`)).toHaveLength(5);
  });

  it('gives the day that the user chooses', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<TabletMonth days={DECEMBER} selected="2026-12-03" onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: /^jeudi 10 décembre/u }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('2026-12-10');
  });

  it('says that it is busy while another month loads', () => {
    render(<TabletMonth days={DECEMBER} isUpdating />);

    expect(screen.getByRole('region', { name: 'Calendrier du mois' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('renders an empty grid without props, and a day without onSelect does nothing', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TabletMonth />);

    const grid = screen.getByRole('region', { name: 'Calendrier du mois' });
    expect(within(grid).queryAllByRole('listitem')).toEqual([]);
    expect(grid).toHaveAttribute('aria-busy', 'false');

    rerender(<TabletMonth days={DECEMBER} />);
    await user.click(screen.getByRole('button', { name: /^jeudi 3 décembre/u }));
    expect(screen.getByRole('button', { name: /^jeudi 3 décembre/u })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});
