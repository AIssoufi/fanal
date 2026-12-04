import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CalendarEntry } from '../../types';
import { getMonthGrid } from '../../utils/month';
import { MonthGrid, type MonthGridProps } from './MonthGrid';

/** Days of December 2026. */
const DECEMBER = getMonthGrid('2026-12-03');

/** « Portrait de verrier », scheduled on 3 December at noon on LinkedIn. */
const PORTRAIT: CalendarEntry = {
  id: 'portrait',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

/**
 * Renders the grid inside a router, so that its links work.
 *
 * @param props Props of the grid.
 * @returns The render result.
 */
function renderGrid(props: MonthGridProps = {}) {
  return renderWithRouter({ ui: <MonthGrid {...props} />, path: '/calendrier' });
}

/**
 * Finds a day of the grid by its name.
 *
 * @param name The day in full, « jeudi 3 décembre ».
 * @returns Its cell.
 */
function dayCell(name: string): HTMLElement {
  const cell = screen.getByText(name).closest('li');
  if (!(cell instanceof HTMLElement)) {
    throw new Error(`No day ${name}.`);
  }
  return cell;
}

describe('MonthGrid', () => {
  it('renders an empty grid without props', async () => {
    await renderGrid();

    const grid = screen.getByRole('region', { name: 'Calendrier du mois' });
    expect(within(grid).queryAllByRole('listitem')).toEqual([]);
    expect(grid).toHaveAttribute('tabindex', '0');
  });

  it('draws the days of the month and of the weeks around it', async () => {
    await renderGrid({ days: DECEMBER, today: '2026-12-03' });

    const grid = screen.getByRole('region', { name: 'Calendrier du mois' });
    const days = within(grid).getByRole('list');
    expect(within(days).getAllByRole('listitem')).toHaveLength(35);
    expect(within(days).getAllByRole('listitem')[0]).toHaveTextContent('30lundi 30 novembre');
    expect(dayCell('jeudi 3 décembre')).toHaveAttribute('aria-current', 'date');
    expect(dayCell('mercredi 2 décembre')).not.toHaveAttribute('aria-current');
    expect(await findAxeViolations(grid)).toEqual([]);
  });

  it('shows the posts of a day, each a link to its week', async () => {
    const entries = new Map([['2026-12-03', [PORTRAIT]]]);
    await renderGrid({ days: DECEMBER, entriesByDay: entries, today: '2026-12-03' });

    const link = within(dayCell('jeudi 3 décembre')).getByRole('link');
    expect(link).toHaveTextContent('12:00 · ProgramméePortrait de verrier');
    expect(link).toHaveAttribute(
      'href',
      '/calendrier?vue=semaine&jour=2026-12-03&publication=portrait',
    );
    expect(within(link).getByRole('img', { name: 'LinkedIn' })).toBeInTheDocument();
  });

  it('leaves out the posts of the days around the month', async () => {
    const entries = new Map([['2026-11-30', [{ ...PORTRAIT, date: '2026-11-30' }]]]);
    await renderGrid({ days: DECEMBER, entriesByDay: entries });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('tells that the posts are loading', async () => {
    await renderGrid({ days: DECEMBER, isUpdating: true });

    expect(screen.getByRole('region', { name: 'Calendrier du mois' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
