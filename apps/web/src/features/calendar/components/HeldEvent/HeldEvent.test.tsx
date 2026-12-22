import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CalendarEntry } from '../../types';
import { HeldEvent } from './HeldEvent';
import { refusedLayer } from './HeldEvent.css';

/** « Nouvelles suspensions » of the boards. */
const ENTRY: CalendarEntry = {
  id: 'post',
  date: '2026-12-10',
  time: '09:30',
  title: 'Nouvelles suspensions',
  status: 'scheduled',
  networks: ['x'],
};

describe('HeldEvent', () => {
  it('renders nothing without a post or its place', () => {
    const { container, rerender } = render(<HeldEvent />);
    expect(container).toBeEmptyDOMElement();

    rerender(<HeldEvent entry={ENTRY} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the post at the place and the width it had, hidden from screen readers', () => {
    const { container } = render(
      <HeldEvent entry={ENTRY} place={{ left: 40, top: 60, width: 96 }} />,
    );

    const layer = container.firstElementChild;
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer).not.toHaveClass(refusedLayer);
    expect(layer?.firstElementChild).toHaveStyle({ left: '40px', top: '60px', width: '96px' });
    expect(screen.getByText('09:30 · Programmée')).toBeInTheDocument();
  });

  it('shows the cursor of a refusal over a day that does not take the post', () => {
    const { container } = render(
      <HeldEvent entry={ENTRY} place={{ left: 0, top: 0, width: 96 }} isRefused />,
    );

    expect(container.firstElementChild).toHaveClass(refusedLayer);
  });
});
