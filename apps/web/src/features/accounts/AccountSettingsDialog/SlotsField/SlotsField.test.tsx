import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { SlotsField } from './SlotsField';

/** Slots of the Facebook page of the AccountSettings mockup. */
const MOCKUP_SLOTS = ['09:30', '12:00', '18:00'];

/** Twelve slots, the most that an account keeps. */
const FULL = Array.from({ length: 12 }, (_, hour) => `${String(hour + 8).padStart(2, '0')}:00`);

/** Props of {@link ControlledSlots}. */
interface ControlledSlotsProps {
  /** Slots it starts with. */
  initial?: string[];
  /** Spy of the changes. */
  onChange?: (slots: string[]) => void;
}

/**
 * Slots field that keeps its slots, as the form does.
 *
 * @returns The field.
 */
function ControlledSlots({ initial = MOCKUP_SLOTS, onChange }: ControlledSlotsProps) {
  const [slots, setSlots] = useState(initial);
  return (
    <SlotsField
      slots={slots}
      onChange={(next) => {
        onChange?.(next);
        setSlots(next);
      }}
    />
  );
}

/**
 * Returns the labels of the chips, in their order.
 *
 * @returns Such as `['09 h 30', '12 h 00']`.
 */
function chipLabels(): string[] {
  const list = screen.queryByRole('list');
  if (!list) {
    return [];
  }
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}

/**
 * Returns the time of a new slot.
 *
 * @returns The field « Heure du nouveau créneau ».
 */
function newSlotField(): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>('Heure du nouveau créneau');
}

describe('SlotsField', () => {
  it('shows the slots of the mockup as chips, under their label and hint', async () => {
    const { container } = render(<SlotsField slots={MOCKUP_SLOTS} />);

    const group = screen.getByRole('group', { name: 'Créneaux habituels' });
    expect(group).toHaveAccessibleDescription(
      'Proposés en premier quand vous programmez sur ce compte.',
    );
    expect(chipLabels()).toEqual(['09 h 30', '12 h 00', '18 h 00']);
    expect(
      within(group)
        .getAllByRole('button', { name: /^Retirer le créneau/u })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Retirer le créneau 09:30', 'Retirer le créneau 12:00', 'Retirer le créneau 18:00']);
    expect(newSlotField()).toHaveAttribute('type', 'time');
    expect(within(group).getByRole('button', { name: 'Ajouter un créneau' })).toBeEnabled();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('sorts the slots, each once, and leaves out the values that are not a time', () => {
    render(<SlotsField slots={['18:00', '9:30', '09:30', '18:00', '']} />);

    expect(chipLabels()).toEqual(['09 h 30', '18 h 00']);
  });

  it('shows no chip without slots, and still offers to add one', () => {
    render(<SlotsField />);

    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ajouter un créneau' })).toBeInTheDocument();
  });

  it('removes a slot, then gives the focus to the time of a new one', async () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Retirer le créneau 12:00' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['09:30', '18:00']);
    expect(chipLabels()).toEqual(['09 h 30', '18 h 00']);
    expect(newSlotField()).toHaveFocus();
  });

  it('adds the time typed at its place, then empties the field', async () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    fireEvent.change(newSlotField(), { target: { value: '07:15' } });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un créneau' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['07:15', '09:30', '12:00', '18:00']);
    expect(chipLabels()).toEqual(['07 h 15', '09 h 30', '12 h 00', '18 h 00']);
    expect(newSlotField()).toHaveValue('');
  });

  it('opens the list of times on a click anywhere in the field, not only on its icon', async () => {
    render(<ControlledSlots />);
    const showPicker = vi.fn();
    Object.defineProperty(newSlotField(), 'showPicker', { value: showPicker });

    await userEvent.click(newSlotField());

    expect(showPicker).toHaveBeenCalledTimes(1);
  });

  it('adds the time on Enter, which no longer sends the form around it', () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    fireEvent.change(newSlotField(), { target: { value: '20:00' } });
    const isDefaultKept = fireEvent.keyDown(newSlotField(), { key: 'Enter' });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['09:30', '12:00', '18:00', '20:00']);
    expect(isDefaultKept).toBe(false);
  });

  it('leaves the other keys to the field', () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    fireEvent.change(newSlotField(), { target: { value: '20:00' } });
    const isDefaultKept = fireEvent.keyDown(newSlotField(), { key: 'Tab' });

    expect(onChange).not.toHaveBeenCalled();
    expect(isDefaultKept).toBe(true);
  });

  it('gives the focus to the field when no time is typed, and adds nothing', async () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un créneau' }));

    expect(onChange).not.toHaveBeenCalled();
    expect(newSlotField()).toHaveFocus();
  });

  it('keeps the slots as they are for a time already there', async () => {
    const onChange = vi.fn();
    render(<ControlledSlots onChange={onChange} />);

    fireEvent.change(newSlotField(), { target: { value: '12:00' } });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un créneau' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(MOCKUP_SLOTS);
    expect(chipLabels()).toEqual(['09 h 30', '12 h 00', '18 h 00']);
  });

  it('offers no new slot past 12 and says so, until one is removed', async () => {
    render(<ControlledSlots initial={FULL} />);

    expect(chipLabels()).toHaveLength(12);
    expect(screen.queryByLabelText('Heure du nouveau créneau')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ajouter un créneau' })).toBeNull();
    expect(screen.getByText('12 créneaux au plus.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Retirer le créneau 08:00' }));

    expect(newSlotField()).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Ajouter un créneau' })).toBeInTheDocument();
    expect(screen.queryByText('12 créneaux au plus.')).toBeNull();
  });

  it('gives the focus to « 12 créneaux au plus. » once the twelfth slot is added', async () => {
    const user = userEvent.setup();
    render(<ControlledSlots initial={FULL.slice(1)} />);

    fireEvent.change(newSlotField(), { target: { value: '07:00' } });
    await user.click(screen.getByRole('button', { name: 'Ajouter un créneau' }));

    expect(chipLabels()).toHaveLength(12);
    expect(screen.getByText('12 créneaux au plus.')).toHaveFocus();
  });

  it('lets nothing change while disabled', () => {
    render(<SlotsField slots={MOCKUP_SLOTS} disabled />);

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
    expect(newSlotField()).toBeDisabled();
  });
});
