import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { listScheduleTexts } from '../../../../test/schedule';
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

  it('stacks the fields of « Programmer », as the MobileCompose mockup', async () => {
    const user = userEvent.setup();
    render(
      <PhoneSchedule
        date="2026-12-10"
        time="09:30"
        accountCount={3}
        slots={['09:30', '12:00', '18:00']}
      />,
    );

    await user.click(screen.getByRole('button', { name: /^Programmation/u }));

    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    expect(listScheduleTexts(panel)).toEqual([
      'Date',
      'Heure',
      'Créneaux habituels : 09 h 30, 12 h 00, 18 h 00',
      'Fuseau horaire',
      'Répéter cette publication chaque jour',
      'Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes.',
    ]);
    expect(within(panel).getByLabelText('Fuseau horaire')).toHaveAttribute('readonly');
    expect(within(panel).getByRole('checkbox')).not.toBeChecked();
    expect(await findAxeViolations(panel)).toEqual([]);
  });

  it.each([
    { mode: 'now', summary: 'Publication immédiate sur 3 comptes.' },
    {
      mode: 'draft',
      summary: 'Enregistrée en brouillon, visible par toute l’équipe dans Brouillons.',
    },
  ] as const)('keeps the modes and the sentence, without a date ($mode)', async (props) => {
    const user = userEvent.setup();
    render(<PhoneSchedule mode={props.mode} accountCount={3} slots={['09:30']} />);

    await user.click(screen.getByRole('button', { name: /^Programmation/u }));

    const panel = screen.getByRole('dialog', { name: 'Quand publier\u00a0?' });
    const modes = within(panel).getByRole('group', { name: 'Programmation' });
    expect(
      within(modes)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Publier maintenant', 'Programmer', 'Brouillon']);
    expect(listScheduleTexts(panel)).toEqual([props.summary]);
    expect(within(panel).getByRole('button', { name: 'Valider l’horaire' })).toBeInTheDocument();
  });
});
