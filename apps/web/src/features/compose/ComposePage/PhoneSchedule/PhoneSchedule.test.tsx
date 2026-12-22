import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { PhoneSchedule } from './PhoneSchedule';

describe('PhoneSchedule', () => {
  it('asks for a date without props, and opens an empty « Programmer »', async () => {
    const user = userEvent.setup();
    const { container } = render(<PhoneSchedule />);
    const button = screen.getByRole('button', { name: 'Programmation Date à choisir' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(await findAxeViolations(container)).toEqual([]);

    await user.click(button);

    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    expect(within(panel).getByRole('button', { name: 'Programmer' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(panel).getByLabelText('Date')).toHaveValue('');
  });

  it('tells the planned date, and hands each change of the panel over', async () => {
    const user = userEvent.setup();
    const onDateChange = vi.fn();
    const onModeChange = vi.fn();
    render(
      <PhoneSchedule
        date="2026-12-10"
        time="09:30"
        onDateChange={onDateChange}
        onModeChange={onModeChange}
        slots={['09:30', '12:00']}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Programmation Jeudi 10 déc. à 09 h 30' }));
    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    fireEvent.change(within(panel).getByLabelText('Date'), { target: { value: '2026-12-11' } });
    await user.click(within(panel).getByRole('button', { name: 'Brouillon' }));

    expect(onDateChange).toHaveBeenCalledWith('2026-12-11');
    expect(onModeChange).toHaveBeenCalledWith('draft');
    expect(within(panel).getByText('Créneaux habituels : 09 h 30, 12 h 00')).toBeInTheDocument();
  });

  it('closes on « Valider l’horaire »', async () => {
    const user = userEvent.setup();
    render(<PhoneSchedule mode="now" />);
    const button = screen.getByRole('button', { name: 'Programmation Publier maintenant' });
    await user.click(button);

    await user.click(screen.getByRole('button', { name: 'Valider l’horaire' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Escape too', async () => {
    const user = userEvent.setup();
    render(<PhoneSchedule mode="draft" />);
    await user.click(screen.getByRole('button', { name: 'Programmation Brouillon' }));

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('tells what the date lacks under its button, which takes the given id', () => {
    render(<PhoneSchedule buttonId="schedule" dateError="Choisissez une date et une heure." />);

    const button = screen.getByRole('button', { name: /^Programmation/u });
    expect(button).toHaveAttribute('id', 'schedule');
    expect(button).toHaveAccessibleDescription('Choisissez une date et une heure.');
  });

  it.each(['', '   '])('tells nothing for the error %j', (dateError) => {
    render(<PhoneSchedule dateError={dateError} />);

    expect(screen.getByRole('button', { name: /^Programmation/u })).not.toHaveAttribute(
      'aria-describedby',
    );
  });
});
