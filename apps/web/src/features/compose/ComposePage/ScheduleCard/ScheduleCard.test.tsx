import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { listScheduleTexts } from '../../../../test/schedule';
import { ScheduleCard } from './ScheduleCard';

describe('ScheduleCard', () => {
  it('renders without props: "Programmer" chosen, its fields and the sentence', () => {
    render(<ScheduleCard />);

    expect(screen.getByRole('heading', { name: 'Programmation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Programmer', pressed: true })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('');
    expect(screen.getByLabelText('Heure')).toHaveValue('');
    expect(screen.getByLabelText('Fuseau horaire')).toHaveAttribute('readonly');
    expect(
      screen.getByRole('checkbox', { name: 'Répéter cette publication chaque jour' }),
    ).not.toBeChecked();
    expect(
      screen.getByText('Sera publiée à une date à choisir sur aucun compte.'),
    ).toBeInTheDocument();
  });

  it('shows the planned date of the mockup, with the offset of its day', () => {
    render(
      <ScheduleCard
        date="2026-12-10"
        time="09:30"
        repeat
        accountCount={3}
        timeZone="Europe/Paris"
      />,
    );

    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-10');
    expect(screen.getByLabelText('Heure')).toHaveValue('09:30');
    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris (UTC+1)');
    expect(
      screen.getByText(
        'Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes, puis chaque jour à la même heure.',
      ),
    ).toBeInTheDocument();
  });

  it('follows summer time in the offset of the time zone', () => {
    render(<ScheduleCard date="2027-07-01" time="09:30" timeZone="Europe/Paris" />);

    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris (UTC+2)');
  });

  it('leaves out "Publier maintenant" for an editor whose posts go through a review', () => {
    render(<ScheduleCard requiresReview />);

    expect(screen.queryByRole('button', { name: 'Publier maintenant' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Programmer', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Brouillon', pressed: false })).toBeInTheDocument();
  });

  it('offers the three modes otherwise', () => {
    render(<ScheduleCard requiresReview={false} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Publier maintenant',
      'Programmer',
      'Brouillon',
    ]);
  });

  it('hides the date out of "Programmer", and tells what the button will do', () => {
    const { rerender } = render(<ScheduleCard mode="now" accountCount={1} />);

    expect(screen.queryByLabelText('Date')).toBeNull();
    expect(screen.getByText('Publication immédiate sur 1 compte.')).toBeInTheDocument();

    rerender(<ScheduleCard mode="draft" />);

    expect(
      screen.getByText('Enregistrée en brouillon, visible par toute l’équipe dans Brouillons.'),
    ).toBeInTheDocument();
  });

  it('tells each change of the user', async () => {
    const user = userEvent.setup();
    const onModeChange = vi.fn();
    const onDateChange = vi.fn();
    const onTimeChange = vi.fn();
    const onRepeatChange = vi.fn();
    render(
      <ScheduleCard
        onModeChange={onModeChange}
        onDateChange={onDateChange}
        onTimeChange={onTimeChange}
        onRepeatChange={onRepeatChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publier maintenant' }));
    // jsdom empties a date or time field typed key by key: the browser picker fills it at once.
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Heure'), { target: { value: '09:30' } });
    await user.click(screen.getByRole('checkbox'));

    expect(onModeChange).toHaveBeenCalledWith('now');
    expect(onDateChange).toHaveBeenLastCalledWith('2026-12-10');
    expect(onTimeChange).toHaveBeenLastCalledWith('09:30');
    expect(onRepeatChange).toHaveBeenCalledWith(true);
  });

  it('tells what the planned date lacks under "Date"', () => {
    render(<ScheduleCard dateId="date" dateError="Choisissez une date et une heure." />);

    const date = screen.getByLabelText('Date');
    expect(date).toHaveAttribute('id', 'date');
    expect(date).toBeInvalid();
    expect(date).toHaveAccessibleDescription('Choisissez une date et une heure.');
  });

  it('locks every choice when it may not change', async () => {
    const onModeChange = vi.fn();
    render(<ScheduleCard disabled onModeChange={onModeChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Brouillon' }));

    expect(onModeChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Date')).toBeDisabled();
    expect(screen.getByLabelText('Heure')).toBeDisabled();
    expect(screen.getByRole('checkbox')).toBeDisabled();
  });

  it('tells the usual slots of the chosen accounts, which the time field offers', async () => {
    const { container } = render(<ScheduleCard slots={['09:30', '12:00', '18:00']} />);

    expect(screen.getByText('Créneaux habituels : 09 h 30, 12 h 00, 18 h 00')).toBeInTheDocument();
    const time = screen.getByLabelText('Heure');
    const list = document.getElementById(time.getAttribute('list') ?? '');
    expect(list?.tagName).toBe('DATALIST');
    expect([...(list?.querySelectorAll('option') ?? [])].map(({ value }) => value)).toEqual([
      '09:30',
      '12:00',
      '18:00',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps the time zone next to the time, before the usual slots', () => {
    const { container } = render(<ScheduleCard slots={['09:30']} />);

    expect(listScheduleTexts(container)).toEqual([
      'Date',
      'Heure',
      'Fuseau horaire',
      'Créneaux habituels : 09 h 30',
      'Répéter cette publication chaque jour',
      'Sera publiée à une date à choisir sur aucun compte.',
    ]);
  });

  it('tells no usual slot without one, nor out of "Programmer"', () => {
    const { rerender } = render(<ScheduleCard slots={[]} />);
    expect(screen.queryByText(/Créneaux habituels/u)).toBeNull();
    expect(screen.getByLabelText('Heure')).not.toHaveAttribute('list');

    rerender(<ScheduleCard mode="now" slots={['09:30']} />);
    expect(screen.queryByText(/Créneaux habituels/u)).toBeNull();
  });

  it('has no accessibility violation', async () => {
    const { container } = render(
      <ScheduleCard
        date="2026-12-10"
        time="09:30"
        dateError="Choisissez une date et une heure à venir."
      />,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
