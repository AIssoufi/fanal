import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { listScheduleTexts } from '../../../../test/schedule';
import { ScheduleFields } from './ScheduleFields';

/** Usual slots of the tests, as the fields tell them. */
const SLOTS_TEXT = 'Créneaux habituels : 09 h 30, 12 h 00';

/** Label of the daily repetition. */
const REPEAT_TEXT = 'Répéter cette publication chaque jour';

/** Sentence of a schedule without a date nor an account. */
const EMPTY_SUMMARY = 'Sera publiée à une date à choisir sur aucun compte.';

describe('ScheduleFields', () => {
  it('shows the modes, the fields of « Programmer » and the sentence, without a card title', () => {
    render(<ScheduleFields />);

    expect(screen.getByRole('group', { name: 'Programmation' })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByLabelText('Date')).toHaveValue('');
    expect(screen.getByLabelText('Heure')).toHaveValue('');
    expect(
      screen.getByText('Sera publiée à une date à choisir sur aucun compte.'),
    ).toBeInTheDocument();
  });

  it('gives the date field the id the editor focuses', () => {
    render(<ScheduleFields dateId="date" />);

    expect(screen.getByLabelText('Date')).toHaveAttribute('id', 'date');
  });

  it('hands the mode chosen over', async () => {
    const user = userEvent.setup();
    const onModeChange = vi.fn();
    render(<ScheduleFields onModeChange={onModeChange} />);

    await user.click(screen.getByRole('button', { name: 'Brouillon' }));

    expect(onModeChange).toHaveBeenCalledWith('draft');
  });

  it.each([
    { layout: undefined, fields: ['Date', 'Heure', 'Fuseau horaire', SLOTS_TEXT] },
    { layout: 'inline', fields: ['Date', 'Heure', 'Fuseau horaire', SLOTS_TEXT] },
    { layout: 'stacked', fields: ['Date', 'Heure', SLOTS_TEXT, 'Fuseau horaire'] },
  ] as const)('lays the planned date out ($layout)', ({ layout, fields }) => {
    const { container } = render(<ScheduleFields layout={layout} slots={['09:30', '12:00']} />);

    expect(listScheduleTexts(container)).toEqual([...fields, REPEAT_TEXT, EMPTY_SUMMARY]);
    expect(screen.getByRole('checkbox', { name: REPEAT_TEXT })).not.toBeChecked();
  });

  it.each(['inline', 'stacked'] as const)(
    'leaves the usual slots out without one (%s)',
    (layout) => {
      const { container } = render(<ScheduleFields layout={layout} slots={[]} />);

      expect(listScheduleTexts(container)).toEqual([
        'Date',
        'Heure',
        'Fuseau horaire',
        REPEAT_TEXT,
        EMPTY_SUMMARY,
      ]);
    },
  );
});
