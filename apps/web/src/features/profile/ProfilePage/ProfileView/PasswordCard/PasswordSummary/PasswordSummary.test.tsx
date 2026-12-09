import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PasswordSummary } from './PasswordSummary';

describe('PasswordSummary', () => {
  it('renders the button alone without any prop, and keeps the focus away', async () => {
    const user = userEvent.setup();
    const { container } = render(<PasswordSummary />);

    const button = screen.getByRole('button', { name: 'Modifier le mot de passe' });
    expect(container.querySelector('p')).toBeNull();
    expect(button).not.toHaveFocus();
    await user.click(button);
  });

  it('tells when the password last changed', () => {
    render(<PasswordSummary info="Modifié pour la dernière fois il y a 3 mois." />);

    expect(screen.getByText('Modifié pour la dernière fois il y a 3 mois.')).toBeInTheDocument();
  });

  it('opens the form from its button', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<PasswordSummary onEdit={onEdit} />);

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('takes the focus when asked, once the form closed', () => {
    render(<PasswordSummary focusOnMount />);

    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveFocus();
  });

  it('gives its button the text it is given, such as for an account created with Google', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<PasswordSummary editLabel="Choisir un mot de passe" onEdit={onEdit} />);

    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Modifier le mot de passe' })).toBeNull();
  });
});
