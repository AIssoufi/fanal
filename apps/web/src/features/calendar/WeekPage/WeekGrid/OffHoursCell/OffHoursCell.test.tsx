import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import type { CalendarEntry } from '../../../types';
import { OffHoursCell } from './OffHoursCell';

/**
 * Builds a post of 3 December.
 *
 * @param id Its id and its title.
 * @param time Its time, `HH:MM`.
 * @returns The post, scheduled.
 */
function entry(id: string, time: string): CalendarEntry {
  return { id, date: '2026-12-03', time, title: id, status: 'scheduled', networks: [] };
}

/** Posts of a day, in no order: two before 08:00, one in the hours, two after 19:00. */
const DAY = [
  entry('Nuit', '22:15'),
  entry('Aube', '07:15'),
  entry('Midi', '12:00'),
  entry('Soir', '19:30'),
  entry('Matin', '06:30'),
];

/** « Avant 8 h », whose space keeps « 8 h » on one line. */
const BEFORE = /^Avant 8\sh$/u;

/** « Après 19 h ». */
const AFTER = /^Après 19\sh$/u;

describe('OffHoursCell', () => {
  it('renders nothing without props', () => {
    const { container } = render(<OffHoursCell />);

    expect(container).toBeEmptyDOMElement();
  });

  it('lists the posts before 08:00 with their time, the earliest first', async () => {
    const { container } = render(<OffHoursCell count={3} entries={DAY} selectedId="Aube" />);

    const list = screen.getByRole('list', { name: BEFORE });
    const posts = within(list).getAllByRole('button');
    expect(posts.map((post) => post.textContent)).toEqual([
      '06:30 · ProgramméeMatin',
      '07:15 · ProgramméeAube',
    ]);
    expect(posts[1]).toHaveAttribute('aria-pressed', 'true');
    expect(posts[1]?.parentElement).toHaveStyle({ top: '58px' });
    expect(container.firstElementChild).toHaveStyle({ height: '168px' });
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('lists the posts after 19:00 in the row under the hours', () => {
    render(<OffHoursCell row="after" count={2} entries={DAY} />);

    const list = screen.getByRole('list', { name: AFTER });
    expect(
      within(list)
        .getAllByRole('button')
        .map((post) => post.textContent),
    ).toEqual(['19:30 · ProgramméeSoir', '22:15 · ProgramméeNuit']);
  });

  it('keeps the height of the row in a day without a post in it', () => {
    const { container } = render(<OffHoursCell count={2} entries={[entry('Midi', '12:00')]} />);

    expect(container.firstElementChild).toHaveStyle({ height: '112px' });
    expect(screen.queryByRole('list')).toBeNull();
  });

  it.each([0, -1, Number.NaN])('renders nothing for a row of %j posts', (count) => {
    const { container } = render(<OffHoursCell count={count} entries={DAY} />);

    expect(container).toBeEmptyDOMElement();
  });
});
