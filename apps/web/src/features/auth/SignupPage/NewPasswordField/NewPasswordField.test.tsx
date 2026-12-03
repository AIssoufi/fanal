import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { getPasswordChecks } from '../../utils/rules';
import { NewPasswordField } from './NewPasswordField';

describe('NewPasswordField', () => {
  it('describes the input with the rules of the password', async () => {
    const { container } = render(<NewPasswordField checks={getPasswordChecks('')} />);

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'new-password');
    expect(input).toHaveAccessibleDescription('8 caractères minimum un chiffre une majuscule');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('adds its error to the description and marks the input invalid', () => {
    render(
      <NewPasswordField
        checks={getPasswordChecks('Lanterne2026')}
        error="Le mot de passe doit respecter les trois règles."
      />,
    );

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      '8 caractères minimum un chiffre une majuscule Le mot de passe doit respecter les trois règles.',
    );
  });

  it('renders the input alone without props', () => {
    render(<NewPasswordField />);

    const input = screen.getByLabelText('Mot de passe');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('stays a new password field whatever type it is given', () => {
    render(<NewPasswordField {...({ type: 'text', autoComplete: 'off' } as object)} />);

    const input = screen.getByLabelText('Mot de passe');
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'new-password');
  });
});
