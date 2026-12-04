import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import type { CalendarEntry } from '../../types';
import { getWeekDays } from '../../utils/week';
import { WeekGrid } from './WeekGrid';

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
});
