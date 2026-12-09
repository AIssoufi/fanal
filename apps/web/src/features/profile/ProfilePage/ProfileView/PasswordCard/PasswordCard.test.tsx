import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../../api/session/store';
import { mockAuthState } from '../../../../../mocks/auth/state';
import { findAxeViolations } from '../../../../../test/axe';
import { createQueryWrapper } from '../../../../../test/query';
import { openGoogleSignUpTestSession, signInWithMocks } from '../../../../../test/session';
import { PasswordCard } from './PasswordCard';

/** A winter day of the mockups. */
const NOW = new Date('2026-12-04T10:00:00Z');

/** When the password of the demo account last changed. */
const CHANGED_AT = '2026-09-03T07:30:00Z';

/** Line of the card of an account created with Google, from the decision on #148. */
const GOOGLE_INFO =
  'Vous vous connectez avec Google. Ajoutez un mot de passe pour pouvoir aussi vous connecter avec votre e-mail.';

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

/**
 * Renders the card of an account created with Google, inside a data layer.
 *
 * @returns The render result.
 */
function renderGoogleCard() {
  return render(<PasswordCard passwordChangedAt={CHANGED_AT} hasPassword={false} now={NOW} />, {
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

  it.each([undefined, true])('keeps the card of an account with a password for %j', (value) => {
    render(<PasswordCard passwordChangedAt={CHANGED_AT} hasPassword={value} now={NOW} />, {
      wrapper: createQueryWrapper(),
    });

    expect(screen.getByText('Modifié pour la dernière fois il y a 3 mois.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toBeInTheDocument();
  });
});

describe('PasswordCard of an account created with Google', () => {
  it('offers to choose a password, without the age of a password it does not have', () => {
    renderGoogleCard();

    expect(screen.getByRole('heading', { level: 2, name: 'Mot de passe' })).toBeInTheDocument();
    expect(screen.getByText(GOOGLE_INFO)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choisir un mot de passe' })).toBeInTheDocument();
    expect(screen.queryByText(/Modifié pour la dernière fois/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Modifier le mot de passe' })).toBeNull();
  });

  it('opens a form of the new password alone, and closes it back on its button', async () => {
    const user = userEvent.setup();
    renderGoogleCard();

    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));

    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveFocus();
    expect(screen.queryByLabelText('Mot de passe actuel')).toBeNull();
    expect(
      screen.getByText('8 caractères minimum, dont un chiffre et une majuscule'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mettre à jour' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByLabelText('Nouveau mot de passe')).toBeNull();
    expect(screen.getByRole('button', { name: 'Choisir un mot de passe' })).toHaveFocus();
    expect(screen.getByText(GOOGLE_INFO)).toBeInTheDocument();
  });

  it('closes on "Mot de passe enregistré à l’instant." once saved, as a card with a password', async () => {
    const user = userEvent.setup();
    const { user: jade } = await openGoogleSignUpTestSession();
    renderGoogleCard();

    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect(await screen.findByText('Mot de passe enregistré à l’instant.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveFocus();
    expect(screen.queryByText(GOOGLE_INFO)).toBeNull();
    expect(mockAuthState.accounts.find(({ id }) => id === jade.id)?.password).toBe('Phare2027');
    expect(sessionStore.getState().session?.user.has_password).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }));

    expect(screen.getByLabelText('Mot de passe actuel')).toHaveFocus();
  });

  it('keeps the form and its error for a new password that breaks a rule', async () => {
    const user = userEvent.setup();
    renderGoogleCard();

    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'phare');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect(
      await screen.findByText(
        'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nouveau mot de passe')).toBeInTheDocument();
  });

  it('has no axe violation, closed or open', async () => {
    const user = userEvent.setup();
    const { container } = renderGoogleCard();

    expect(await findAxeViolations(container)).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));

    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('asks for the current password once the profile says that a password was chosen meanwhile', async () => {
    const user = userEvent.setup();
    const { rerender } = renderGoogleCard();
    await user.click(screen.getByRole('button', { name: 'Choisir un mot de passe' }));
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');

    rerender(<PasswordCard passwordChangedAt={CHANGED_AT} hasPassword now={NOW} />);

    await waitFor(() => {
      expect(screen.getByLabelText('Mot de passe actuel')).toHaveFocus();
    });
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Mettre à jour' })).toBeInTheDocument();
  });
});
