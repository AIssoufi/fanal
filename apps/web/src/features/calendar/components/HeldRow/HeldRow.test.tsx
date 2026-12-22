import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CalendarEntry } from '../../types';
import { HeldRow } from './HeldRow';

/** « Portrait de verrier » of the boards. */
const ENTRY: CalendarEntry = {
  id: 'post',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

describe('HeldRow', () => {
  it('renders nothing without a post or its place', () => {
    const { container, rerender } = render(<HeldRow />);
    expect(container).toBeEmptyDOMElement();

    rerender(<HeldRow entry={ENTRY} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the place and the size of the row, without « Déplacer »', () => {
    const { container } = render(
      <HeldRow entry={ENTRY} place={{ left: 20, top: 700, width: 660, height: 62 }} />,
    );

    expect(container.firstElementChild?.firstElementChild).toHaveStyle({
      left: '20px',
      top: '700px',
      width: '660px',
      height: '62px',
    });
    expect(container).toHaveTextContent('12:00Portrait de verrierProgrammée · LinkedIn');
    expect(screen.queryByRole('button', { hidden: true })).toBeNull();
  });
});
