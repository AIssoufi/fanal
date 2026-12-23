import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ProfileResponse } from '../../../../api/types';
import { mockAuthState } from '../../../../mocks/auth/state';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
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
  has_password: true,
  session_started_at: '2026-12-01T08:15:00Z',
  is_demo: false,
};

/**
 * Renders the view of the demo profile for the signed-in demo account.
 *
 * @param onLogOut Called by "Se déconnecter".
 * @returns The render result.
 */
async function renderView(onLogOut?: () => unknown) {
  await signInWithMocks();
  return renderWithRouter({
    ui: <ProfileView profile={PROFILE} now={NOW} onLogOut={onLogOut} />,
  });
}

/** Profile of Visiteur Démo, the shared demo account, as the API answers it. */
const DEMO_PROFILE: ProfileResponse = {
  ...PROFILE,
  id: '3c9e7a51-2b4d-4e8f-9a06-1d5f7b8c9e20',
  name: 'Visiteur Démo',
  email: 'demo@maisonlumen.fr',
  session_started_at: '2026-12-04T08:32:00Z',
  is_demo: true,
};

describe('ProfileView', () => {
  it('shows the profile of Visiteur Démo as the DemoProfile mockup', async () => {
    await signInWithMocks();
    const { container } = await renderWithRouter({
      ui: <ProfileView profile={DEMO_PROFILE} now={NOW} role="editor" requiresReview={false} />,
    });

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAttribute('readonly');
    expect(screen.getByRole('heading', { name: 'Notifications par e-mail' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Votre accès à la démo' })).toBeInTheDocument();
    expect(screen.getByText('Rédacteur')).toBeInTheDocument();
    expect(screen.getByText('Publie sans validation')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mot de passe' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Modifier le mot de passe' })).toBeNull();
    expect(
      screen.getByText(
        'Dans la démo depuis 09 h 32. La remise à zéro de cette nuit fermera la session.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitter la démo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Supprimer mon compte' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Supprimer mon compte' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows none of the cards of the demo to another account', async () => {
    await renderView();

    expect(screen.queryByRole('heading', { name: 'Votre accès à la démo' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Notifications par e-mail' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Modifier le mot de passe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument();
  });

  it('renders the header and the cards without any prop', async () => {
    await renderWithRouter({ ui: <ProfileView /> });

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

  it('disables "Se déconnecter" while a sign-out is on its way', async () => {
    await renderWithRouter({ ui: <ProfileView profile={PROFILE} now={NOW} isLoggingOut /> });

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
  });

  it('ends with the legal links, as the Profile mockup', async () => {
    await renderView();

    const links = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(links.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(links.getByRole('link', { name: 'Politique de confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });

  it('has no axe violation', async () => {
    const { container } = await renderView();

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
