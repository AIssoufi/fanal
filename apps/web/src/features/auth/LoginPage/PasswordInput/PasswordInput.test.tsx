import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('hides the password behind a labelled field', async () => {
    const { container } = render(<PasswordInput autoComplete="current-password" />);

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'current-password');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows then hides the password with the eye button', async () => {
    const user = userEvent.setup();
    render(<PasswordInput />);

    await user.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }));

    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'text');
    const hideButton = screen.getByRole('button', { name: 'Masquer le mot de passe' });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(hideButton);

    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Afficher le mot de passe' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('works from the keyboard: the input, then the eye button', async () => {
    const user = userEvent.setup();
    render(<PasswordInput />);

    await user.tab();
    await user.keyboard('Lanterne2026');
    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.getByLabelText('Mot de passe')).toHaveValue('Lanterne2026');
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'text');
  });

  it('marks the field invalid and tells its error', () => {
    render(<PasswordInput error="Saisissez votre mot de passe." />);

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Saisissez votre mot de passe.');
  });

  it('shows the action of the label row', () => {
    render(<PasswordInput label="Mot de passe" labelAction={<a href="/oubli">Oublié ?</a>} />);

    expect(screen.getByRole('link', { name: 'Oublié ?' })).toBeInTheDocument();
  });

  it('stays a password field whatever type it is given', () => {
    render(<PasswordInput {...({ type: 'text' } as object)} />);

    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'password');
  });
});
