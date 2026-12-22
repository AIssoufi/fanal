import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import type { CalendarEntry } from '../../types';
import { getWeekDays } from '../../utils/week';
import { pastWash } from './pastWash.css';
import { WeekGrid } from './WeekGrid';
import { hiddenHour } from './WeekGrid.css';

/** Days of the week of the CalendarWeek mockup. */
const WEEK = getWeekDays('2026-12-03');

/** « Portrait de verrier », on 3 December at noon. */
const PORTRAIT: CalendarEntry = {
  id: 'portrait',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

/** « Soufflage en direct », on 3 December at 18:00. */
const SOUFFLAGE: CalendarEntry = {
  ...PORTRAIT,
  id: 'soufflage',
  time: '18:00',
  title: 'Soufflage en direct',
};

/**
 * Finds a day of the week by its name.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns Its column.
 */
function dayColumn(name: string): HTMLElement {
  const column = screen.getByText(name).closest('li');
  if (!(column instanceof HTMLElement)) {
    throw new Error(`No day ${name}.`);
  }
  return column;
}

describe('WeekGrid', () => {
  it('renders an empty week without props', () => {
    render(<WeekGrid />);

    const week = screen.getByRole('region', { name: 'Semaine' });
    expect(within(week).queryAllByRole('listitem')).toEqual([]);
    expect(week).toHaveAttribute('tabindex', '0');
    expect(week).toHaveAttribute('aria-busy', 'false');
  });

  it('draws the days and the hours of the CalendarWeek mockup', async () => {
    const { container } = render(<WeekGrid days={WEEK} today="2026-12-03" />);

    const week = screen.getByRole('region', { name: 'Semaine' });
    expect(within(week).getAllByRole('listitem')).toHaveLength(7);
    expect(week).toHaveTextContent(/^lun\.30mar\.1mer\.2jeu\.3ven\.4sam\.5dim\.6/u);
    expect(week).toHaveTextContent(/08:0009:00.*19:00/u);
    expect(dayColumn('jeudi 3 décembre')).toHaveAttribute('aria-current', 'date');
    expect(dayColumn('mardi 1er décembre')).not.toHaveAttribute('aria-current');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('places the posts of a day at their time and tells the one picked', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <WeekGrid
        days={WEEK}
        entriesByDay={new Map([['2026-12-03', [PORTRAIT, SOUFFLAGE]]])}
        selectedId="portrait"
        onSelect={onSelect}
      />,
    );

    const [portrait, soufflage] = within(dayColumn('jeudi 3 décembre')).getAllByRole('button');
    expect(portrait).toHaveTextContent('12:00 · ProgramméePortrait de verrier');
    expect(portrait).toHaveAttribute('aria-pressed', 'true');
    expect(portrait?.parentElement).toHaveStyle({ top: '226px' });
    expect(soufflage).toHaveAttribute('aria-pressed', 'false');
    expect(soufflage?.parentElement).toHaveStyle({ top: '562px' });
    if (!soufflage) {
      throw new Error('No « Soufflage en direct ».');
    }

    await user.click(soufflage);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('soufflage');
  });

  it('lists the posts out of the hours above and under them, with their real time', async () => {
    const early = { ...PORTRAIT, id: 'early', time: '06:30', title: 'Atelier' };
    const late = { ...PORTRAIT, id: 'late', time: '21:45', title: 'Nocturne' };
    const evening = { ...PORTRAIT, id: 'evening', time: '19:01', title: 'Soirée' };
    const { container } = render(
      <WeekGrid
        days={WEEK}
        entriesByDay={
          new Map([
            ['2026-12-03', [early, PORTRAIT, late]],
            ['2026-12-05', [evening, { ...late, id: 'late-saturday' }]],
          ])
        }
      />,
    );

    const thursday = dayColumn('jeudi 3 décembre');
    expect(
      within(thursday)
        .getAllByRole('button')
        .map((post) => post.textContent),
    ).toEqual([
      '06:30 · ProgramméeAtelier',
      '12:00 · ProgramméePortrait de verrier',
      '21:45 · ProgramméeNocturne',
    ]);
    expect(within(thursday).getByRole('list', { name: /^Avant 8\sh$/u })).toBeInTheDocument();
    expect(within(thursday).getByRole('list', { name: /^Après 19\sh$/u })).toBeInTheDocument();
    const saturday = dayColumn('samedi 5 décembre');
    const after = within(saturday).getByRole('list', { name: /^Après 19\sh$/u });
    expect(within(after).getAllByRole('button')).toHaveLength(2);
    // Each row takes the height of the day that has the most, in every day and on the left.
    expect(within(saturday).queryByRole('list', { name: /^Avant/u })).toBeNull();
    expect(after.parentElement).toHaveStyle({ height: '112px' });
    expect(screen.getByText(/^Avant 8\sh$/u)).toHaveStyle({ height: '56px' });
    expect(screen.getByText(/^Après 19\sh$/u)).toHaveStyle({ height: '112px' });
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows no row out of the hours for a week without such posts', () => {
    render(
      <WeekGrid
        days={WEEK}
        entriesByDay={
          new Map([['2026-12-03', [PORTRAIT, { ...PORTRAIT, id: 'last', time: '19:00' }]]])
        }
      />,
    );

    expect(screen.queryByText(/^Avant/u)).toBeNull();
    expect(screen.queryByText(/^Après/u)).toBeNull();
    expect(screen.getAllByRole('list')).toHaveLength(2);
  });

  it('draws the time it is in the day of today only', () => {
    render(<WeekGrid days={WEEK} today="2026-12-03" nowLine={{ date: '2026-12-03', top: 56 }} />);

    const line = dayColumn('jeudi 3 décembre').querySelector('[aria-hidden="true"]');
    expect(line).toHaveStyle({ top: '56px' });
    expect(dayColumn('mercredi 2 décembre').querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('tells that the posts are loading', () => {
    render(<WeekGrid days={WEEK} isUpdating />);

    expect(screen.getByRole('region', { name: 'Semaine' })).toHaveAttribute('aria-busy', 'true');
  });

  it('washes what has passed while a post is held, and shows the time aimed at', () => {
    const now = { date: '2026-12-03', time: '10:30' };
    const { container, rerender } = render(<WeekGrid days={WEEK} now={now} />);
    expect(container.querySelector(`.${pastWash}`)).toBeNull();

    rerender(
      <WeekGrid
        days={WEEK}
        now={now}
        isHeld
        dropSlot={{ kind: 'open', date: '2026-12-04', row: 'hours', time: '14:45' }}
      />,
    );

    const heights = [...container.querySelectorAll<HTMLElement>(`.${pastWash}`)].map(
      ({ style }) => style.height,
    );
    expect(heights).toEqual(['672px', '672px', '672px', '140px']);
    expect(screen.getByText('14:45')).toHaveStyle({ top: '378px' });
    expect(screen.getByText('15:00')).toHaveClass(hiddenHour);
    expect(screen.getByText('14:00')).not.toHaveClass(hiddenHour);
  });
});
