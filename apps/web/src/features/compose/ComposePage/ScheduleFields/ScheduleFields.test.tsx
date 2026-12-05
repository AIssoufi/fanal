import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ScheduleFields } from './ScheduleFields';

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
});
