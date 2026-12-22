import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { getWeekDays } from '../../utils/week';
import { WeekStrip } from './WeekStrip';
import { closedDay, dotWithPosts, refusedDay, targetDay } from './WeekStrip.css';

/** The week of Thursday 3 December 2026, from Monday 30 November. */
const WEEK = getWeekDays('2026-12-03');

describe('WeekStrip', () => {
  it('draws the seven days, today, the day chosen and the days with posts', async () => {
    const { container } = render(
      <WeekStrip
        days={WEEK}
        today="2026-12-03"
        selected="2026-12-05"
        daysWithPosts={new Set(['2026-12-01', '2026-12-03'])}
      />,
    );

    const group = screen.getByRole('group', { name: 'Jours de la semaine' });
    const days = within(group).getAllByRole('button');
    expect(days.map((day) => day.getAttribute('aria-label'))).toEqual([
      'lundi 30 novembre',
      'mardi 1er décembre',
      'mercredi 2 décembre',
      'jeudi 3 décembre',
      'vendredi 4 décembre',
      'samedi 5 décembre',
      'dimanche 6 décembre',
    ]);
    expect(days.map((day) => day.textContent)).toEqual([
      'lun.30',
      'mar.1',
      'mer.2',
      'jeu.3',
      'ven.4',
      'sam.5',
      'dim.6',
    ]);
    expect(days[3]).toHaveAttribute('aria-current', 'date');
    expect(days[3]).toHaveAttribute('aria-pressed', 'false');
    expect(days[5]).toHaveAttribute('aria-pressed', 'true');
    expect(days[5]).not.toHaveAttribute('aria-current');
    const dotted = days.filter((day) => day.querySelector(`.${dotWithPosts}`) !== null);
    expect(dotted.map((day) => day.getAttribute('aria-label'))).toEqual([
      'mardi 1er décembre',
      'jeudi 3 décembre',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('dims the past days while a post is held, except its own', () => {
    render(<WeekStrip days={WEEK} today="2026-12-03" heldDate="2026-12-01" />);

    const dimmed = screen.getAllByRole('button').map((day) => day.classList.contains(closedDay));

    expect(dimmed).toEqual([true, false, true, false, false, false, false]);
  });

  it.each([
    ['a target', { kind: 'open', date: '2026-12-05', time: '12:00' }, targetDay],
    ['a refusal', { kind: 'refused', date: '2026-12-02', reason: 'pastDay' }, refusedDay],
    [
      'nothing more on the day of the post',
      { kind: 'own', date: '2026-12-04', time: '12:00' },
      undefined,
    ],
  ] as const)('shows %s on the day aimed at alone', (_name, dropDay, look) => {
    render(<WeekStrip days={WEEK} today="2026-12-03" heldDate="2026-12-04" dropDay={dropDay} />);

    const marked = screen
      .getAllByRole('button')
      .filter(({ classList }) => classList.contains(targetDay) || classList.contains(refusedDay));

    expect(marked.map((day) => day.dataset.dropDay)).toEqual(look ? [dropDay.date] : []);
    expect(marked.every((day) => day.classList.contains(look ?? ''))).toBe(true);
  });

  it('gives the day that the user chooses', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<WeekStrip days={WEEK} selected="2026-12-03" onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: 'dimanche 6 décembre' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('2026-12-06');
  });

  it('renders an empty group without props, and a day without onSelect does nothing', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<WeekStrip />);

    expect(screen.getByRole('group', { name: 'Jours de la semaine' })).toBeEmptyDOMElement();

    rerender(<WeekStrip days={WEEK} />);
    await user.click(screen.getByRole('button', { name: 'lundi 30 novembre' }));
    expect(screen.getByRole('button', { name: 'lundi 30 novembre' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});
