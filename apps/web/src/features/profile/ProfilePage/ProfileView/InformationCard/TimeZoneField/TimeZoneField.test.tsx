import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { TimeZoneField } from './TimeZoneField';

/** Time zones of the mockup. */
const OPTIONS = [
  { value: 'Europe/Paris', label: 'Europe/Paris (UTC+1)' },
  { value: 'Indian/Comoro', label: 'Indian/Comoro (UTC+3)' },
  { value: 'America/Montreal', label: 'America/Montreal (UTC−5)' },
];

describe('TimeZoneField', () => {
  it('renders an empty menu with its label without any prop', () => {
    render(<TimeZoneField />);

    const menu = screen.getByRole('combobox', { name: 'Fuseau horaire' });
    expect(menu.children).toHaveLength(0);
    expect(menu).not.toHaveAttribute('aria-invalid');
  });

  it('lists the time zones, the value selected', () => {
    render(<TimeZoneField options={OPTIONS} defaultValue="Indian/Comoro" />);

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Europe/Paris (UTC+1)',
      'Indian/Comoro (UTC+3)',
      'America/Montreal (UTC−5)',
    ]);
    expect(screen.getByRole('combobox', { name: 'Fuseau horaire' })).toHaveValue('Indian/Comoro');
  });

  it('passes the choice of the user to the menu props', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeZoneField options={OPTIONS} name="timeZone" onChange={onChange} />);

    await user.selectOptions(screen.getByRole('combobox'), 'America/Montreal');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('combobox')).toHaveValue('America/Montreal');
  });

  it('shows an error under the menu, the menu marked invalid', () => {
    render(<TimeZoneField options={OPTIONS} error="Choisissez un fuseau." />);

    const menu = screen.getByRole('combobox', { name: 'Fuseau horaire' });
    expect(menu).toHaveAttribute('aria-invalid', 'true');
    expect(menu).toHaveAccessibleDescription('Choisissez un fuseau.');
  });

  it('ignores a blank error', () => {
    render(<TimeZoneField options={OPTIONS} error="  " />);

    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-invalid');
  });

  it('has no axe violation', async () => {
    const { container } = render(<TimeZoneField options={OPTIONS} />);

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
