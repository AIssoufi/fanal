import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { PlannedDateFields } from './PlannedDateFields';

/**
 * Lists the labels of the fields, in the order of the page.
 *
 * @param container Element that holds them.
 * @returns Their labels.
 */
function labelsOf(container: HTMLElement): (string | null | undefined)[] {
  return [...container.querySelectorAll('input')].map((input) => input.labels?.[0]?.textContent);
}

describe('PlannedDateFields', () => {
  it('renders without props, empty, in Paris', () => {
    render(<PlannedDateFields />);

    expect(screen.getByLabelText('Date')).toHaveValue('');
    expect(screen.getByLabelText('Heure')).toHaveValue('');
    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris (UTC+1)');
    expect(screen.queryByText(/^Créneaux habituels/u)).toBeNull();
  });

  it.each(['inline', 'stacked'] as const)('keeps the order of the fields (%s)', async (layout) => {
    const { container } = render(
      <PlannedDateFields layout={layout} date="2026-12-03" time="12:00" slots={['09:00']} />,
    );

    expect(labelsOf(container)).toEqual(['Date', 'Heure', 'Fuseau horaire']);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('follows summer time at the planned date', () => {
    render(<PlannedDateFields date="2026-07-03" time="12:00" />);

    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris (UTC+2)');
  });

  it('offers the usual slots', () => {
    const { container } = render(<PlannedDateFields slots={['09:00', '18:00']} />);

    expect(screen.getByText(/^Créneaux habituels/u)).toBeInTheDocument();
    const list = screen.getByLabelText('Heure').getAttribute('list');
    expect(container.querySelector('datalist')).toHaveAttribute('id', list);
    expect(container.querySelectorAll('datalist option')).toHaveLength(2);
  });

  it('ties each error to its field', () => {
    render(<PlannedDateFields dateError="Sans date" timeError="Heure passée" />);

    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription('Sans date');
    expect(screen.getByLabelText('Heure')).toHaveAccessibleDescription('Heure passée');
  });

  it('hands over what the user enters, and its fields', async () => {
    const user = userEvent.setup();
    const onDateChange = vi.fn();
    const onTimeChange = vi.fn();
    const dateRef = createRef<HTMLInputElement>();
    const timeRef = createRef<HTMLInputElement>();
    render(
      <PlannedDateFields
        onDateChange={onDateChange}
        onTimeChange={onTimeChange}
        dateRef={dateRef}
        timeRef={timeRef}
      />,
    );

    await user.type(screen.getByLabelText('Date'), '2026-12-05');
    await user.type(screen.getByLabelText('Heure'), '12:00');

    expect(onDateChange).toHaveBeenCalledWith('2026-12-05');
    expect(onTimeChange).toHaveBeenCalledWith('12:00');
    expect(dateRef.current).toBe(screen.getByLabelText('Date'));
    expect(timeRef.current).toBe(screen.getByLabelText('Heure'));
  });

  it('locks its fields', () => {
    render(<PlannedDateFields disabled />);

    expect(screen.getByLabelText('Date')).toBeDisabled();
    expect(screen.getByLabelText('Heure')).toBeDisabled();
  });
});
