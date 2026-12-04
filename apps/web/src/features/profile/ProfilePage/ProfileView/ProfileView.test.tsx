import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ProfileResponse } from '../../../../api/types';
import { mockAuthState } from '../../../../mocks/auth/state';
import { findAxeViolations } from '../../../../test/axe';
import { createQueryWrapper } from '../../../../test/query';
import { signInWithMocks } from '../../../../test/session';
import { ProfileView } from './ProfileView';

/** A winter day of the mockups. */
const NOW = new Date('2026-12-04T10:00:00Z');

/** Profile of the demo account, as the API answers it. */
const PROFILE: ProfileResponse = {
  id: '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7',
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  time_zone: 'Europe/Paris',
  password_changed_at: '2026-09-03T07:30:00Z',
  session_started_at: '2026-12-01T08:15:00Z',
};

/**
 * Renders the view of the demo profile for the signed-in demo account.
 *
 * @param onLogOut Called by "Se déconnecter".
 * @returns The render result.
 */
async function renderView(onLogOut?: () => unknown) {
  await signInWithMocks();
  return render(<ProfileView profile={PROFILE} now={NOW} onLogOut={onLogOut} />, {
    wrapper: createQueryWrapper(),
  });
}

describe('ProfileView', () => {
  it('renders the header and the cards without any prop', () => {
    render(<ProfileView />, { wrapper: createQueryWrapper() });

    expect(screen.getByRole('heading', { level: 1, name: 'Mon profil' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Fuseau horaire' })).toHaveValue('Europe/Paris');
    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeEnabled();
  });

  it('shows the profile as the mockup', async () => {
    await renderView();

    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('Camille Roux');
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveValue(
      'camille@maisonlumen.fr',
    );
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Europe/Paris (UTC+1)',
      'Indian/Comoro (UTC+3)',
      'America/Montreal (UTC−5)',
    ]);
    expect(screen.getByText('Modifié pour la dernière fois il y a 3 mois.')).toBeInTheDocument();
    expect(
      screen.getByText('Session ouverte sur cet ordinateur depuis le 1er décembre.'),
    ).toBeInTheDocument();
  });

  it('saves the card from the button of the header, then says it', async () => {
    const user = userEvent.setup();
    await renderView();

    await user.clear(screen.getByRole('textbox', { name: 'Prénom et nom' }));
    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Camille Roux-Lemaire');
    await user.selectOptions(screen.getByRole('combobox'), 'America/Montreal');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Modifications enregistrées')).toBeInTheDocument();
    expect(mockAuthState.accounts[0]).toMatchObject({
      name: 'Camille Roux-Lemaire',
      timeZone: 'America/Montreal',
    });

    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), ' ');

    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('keeps the card and tells the error of a field', async () => {
    const user = userEvent.setup();
    await renderView();

    await user.clear(screen.getByRole('textbox', { name: 'Prénom et nom' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(await screen.findByText('Renseignez votre prénom et votre nom.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(mockAuthState.accounts[0]?.name).toBe('Camille Roux');
  });

  it('signs out from the "Session" card', async () => {
    const user = userEvent.setup();
    const onLogOut = vi.fn();
    await renderView(onLogOut);

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(onLogOut).toHaveBeenCalledTimes(1);
  });

  it('disables "Se déconnecter" while a sign-out is on its way', () => {
    render(<ProfileView profile={PROFILE} now={NOW} isLoggingOut />, {
      wrapper: createQueryWrapper(),
    });

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
  });

  it('has no axe violation', async () => {
    const { container } = await renderView();

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
