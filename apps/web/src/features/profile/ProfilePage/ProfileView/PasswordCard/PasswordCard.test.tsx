import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { createQueryWrapper } from '../../../../../test/query';
import { signInWithMocks } from '../../../../../test/session';
import { PasswordCard } from './PasswordCard';

/** A winter day of the mockups. */
const NOW = new Date('2026-12-04T10:00:00Z');

/** When the password of the demo account last changed. */
const CHANGED_AT = '2026-09-03T07:30:00Z';

/**
 * Renders the card inside a data layer.
 *
 * @param passwordChangedAt When the password last changed.
 * @returns The render result.
 */
function renderCard(passwordChangedAt: string | undefined = CHANGED_AT) {
  return render(<PasswordCard passwordChangedAt={passwordChangedAt} now={NOW} />, {
    wrapper: createQueryWrapper(),
  });
}

describe('PasswordCard', () => {
  it('renders the title and the button without any prop', () => {
    render(<PasswordCard />, { wrapper: createQueryWrapper() });

    expect(screen.getByRole('heading', { level: 2, name: 'Mot de passe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toBeInTheDocument();
    expect(screen.queryByText(/Modifié pour la dernière fois/)).toBeNull();
  });

  it('tells how long ago the password changed, as the mockup', () => {
    renderCard();

    expect(screen.getByText('Modifié pour la dernière fois il y a 3 mois.')).toBeInTheDocument();
  });

  it('leaves the line out for a date it cannot read', () => {
    renderCard('not a date');

    expect(screen.queryByText(/Modifié pour la dernière fois/)).toBeNull();
  });

  it('opens the form on the current password, and closes it back on its button', async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));

    expect(screen.getByLabelText('Mot de passe actuel')).toHaveFocus();
    expect(screen.queryByText(/Modifié pour la dernière fois/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByLabelText('Mot de passe actuel')).toBeNull();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveFocus();
    expect(screen.getByText('Modifié pour la dernière fois il y a 3 mois.')).toBeInTheDocument();
  });

  it('forgets what was typed once closed', async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));
    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));

    expect(screen.getByLabelText('Mot de passe actuel')).toHaveValue('');
  });

  it('closes on "Mot de passe mis à jour à l’instant." once changed', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));
    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    expect(await screen.findByText('Mot de passe mis à jour à l’instant.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveFocus();
  });

  it('has no axe violation, closed or open', async () => {
    const user = userEvent.setup();
    const { container } = renderCard();

    expect(await findAxeViolations(container)).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
