import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import type { CalendarEntry } from '../../../types';
import type { PlacedEntry } from '../../../utils/weekLayout';
import { WeekGridEvents } from './WeekGridEvents';

/** « Portrait de verrier », on 3 December at noon. */
const PORTRAIT: CalendarEntry = {
  id: 'portrait',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

/** « Atelier », on 3 December at 06:30. */
const MORNING: CalendarEntry = { ...PORTRAIT, id: 'morning', time: '06:30', title: 'Atelier' };

/** Both posts, side by side. */
const PLACED: PlacedEntry[] = [
  { entry: PORTRAIT, top: 226, lane: 0, lanes: 2 },
  { entry: MORNING, top: 2, lane: 1, lanes: 2 },
];

describe('WeekGridEvents', () => {
  it('renders nothing without posts', () => {
    const { container } = render(<WeekGridEvents />);

    expect(container).toBeEmptyDOMElement();
  });

  it('places each post and tells the one picked', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { container } = render(
      <WeekGridEvents placed={PLACED} selectedId="morning" onSelect={onSelect} />,
    );

    const [portrait, morning] = screen.getAllByRole('button');
    expect(portrait).toHaveTextContent('12:00 · ProgramméePortrait de verrier');
    expect(portrait).toHaveAttribute('aria-pressed', 'false');
    expect(portrait?.parentElement).toHaveStyle({
      top: '226px',
      left: 'calc(4px + (100% - 8px) / 2 * 0)',
    });
    expect(morning).toHaveAttribute('aria-pressed', 'true');
    expect(morning?.parentElement).toHaveStyle({ top: '2px' });
    expect(screen.getByRole('list')).not.toHaveAccessibleName();
    if (!morning) {
      throw new Error('No « Atelier ».');
    }

    await user.click(morning);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('morning');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('names the list after its row', () => {
    render(<WeekGridEvents placed={PLACED} label="Avant 8 h" />);

    expect(screen.getByRole('list', { name: 'Avant 8 h' })).toBeInTheDocument();
  });

  it('does not fail when a post is picked without a handler', async () => {
    const user = userEvent.setup();
    render(<WeekGridEvents placed={PLACED} />);

    await user.click(screen.getByRole('button', { name: /Portrait de verrier/u }));

    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
