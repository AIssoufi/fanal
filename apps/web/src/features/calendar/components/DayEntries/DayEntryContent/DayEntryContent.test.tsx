import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CalendarEntry } from '../../../types';
import { DayEntryContent } from './DayEntryContent';
import { leftText } from './DayEntryContent.css';

/** « Portrait de verrier » of the boards. */
const ENTRY: CalendarEntry = {
  id: 'post',
  date: '2026-12-03',
  time: '12:00',
  title: 'Portrait de verrier',
  status: 'scheduled',
  networks: ['linkedin'],
};

describe('DayEntryContent', () => {
  it('says the time, the title, the state and the networks', () => {
    const { container } = render(<DayEntryContent entry={ENTRY} />);

    expect(container).toHaveTextContent('12:00Portrait de verrierProgrammée · LinkedIn');
    expect(screen.getByText('Portrait de verrier')).not.toHaveClass(leftText);
  });

  it('mutes the place left behind', () => {
    render(<DayEntryContent entry={ENTRY} moveState="left" />);

    expect(screen.getByText('Portrait de verrier')).toHaveClass(leftText);
    expect(screen.getByText('12:00')).toHaveClass(leftText);
  });

  it('says « Enregistrement… » in place of the state while saving', () => {
    const { container } = render(<DayEntryContent entry={ENTRY} moveState="saving" />);

    expect(container).toHaveTextContent('Enregistrement…');
    expect(container).not.toHaveTextContent('Programmée');
  });
});
