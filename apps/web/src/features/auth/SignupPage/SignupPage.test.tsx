import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';

/** Values of a sign-up that can be sent. */
const NEW_ACCOUNT = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspaceName: 'Atelier Morel',
};

/** Parameters of {@link fillForm}. */
interface FillFormParams {
  /** User of the test. */
  user: UserEvent;
  /** Values to type; the sign-up of {@link NEW_ACCOUNT} by default. */
  values?: Partial<typeof NEW_ACCOUNT>;
  /** Whether to tick the box of the terms. */
  acceptTerms?: boolean;
}

/**
 * Fills the sign-up form, as a user would.
 *
 * @param params The user, the values and whether to accept the terms.
 */
async function fillForm({ user, values = {}, acceptTerms = true }: FillFormParams) {
  const { name, email, password, workspaceName } = { ...NEW_ACCOUNT, ...values };
  await user.type(screen.getByLabelText('Prénom et nom'), name);
  await user.type(screen.getByLabelText('E-mail professionnel'), email);
  await user.type(screen.getByLabelText('Mot de passe'), password);
  await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), workspaceName);
  if (acceptTerms) {
    await user.click(screen.getByRole('checkbox'));
  }
}

/**
 * Opens the sign-up page, fills the form and sends it.
 *
 * @param values Values to type instead of those of {@link NEW_ACCOUNT}.
 * @returns The user of the test and the history of the app.
 */
async function signUp(values: Partial<typeof NEW_ACCOUNT> = {}) {
  const user = userEvent.setup();
  const view = await renderApp({ path: '/inscription' });
  await fillForm({ user, values });
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
  return { user, ...view };
}

describe('SignupPage', () => {
  it('shows the texts of the Signup mockup, without violation', async () => {
    const { container } = await renderApp({ path: '/inscription' });

    expect(screen.getByRole('heading', { level: 1, name: 'Créer un compte' })).toBeInTheDocument();
    expect(
      screen.getByText('Votre espace de travail est prêt en quelques minutes.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nom de votre marque ou entreprise')).toHaveAccessibleDescription(
      'Il devient le nom de votre espace de travail. Vous pourrez le changer.',
    );
    expect(
      screen.getByRole('checkbox', {
        name: 'J’accepte les conditions d’utilisation et la politique de confidentialité.',
      }),
    ).not.toBeChecked();
    expect(document.title).toBe('Fanal, créer un compte');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('links back to the sign-in, from the brand and from the bottom of the card', async () => {
    await renderApp({ path: '/inscription' });

    expect(screen.getByRole('link', { name: 'Fanal, retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/connexion',
    );
  });

  it('links to the legal pages from the terms and under the card', async () => {
    await renderApp({ path: '/inscription' });

    expect(
      screen.getByRole('link', { name: 'conditions d’utilisation (nouvel onglet)' }),
    ).toHaveAttribute('href', '/mentions-legales#conditions');
    expect(
      screen.getByRole('link', { name: 'politique de confidentialité (nouvel onglet)' }),
    ).toHaveAttribute('href', '/confidentialite');
    const legalLinks = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(legalLinks.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(legalLinks.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });

  it('waits for the names, and tells it under the disabled button', async () => {
    await renderApp({ path: '/inscription' });

    const button = screen.getByRole('button', { name: 'Créer mon compte' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Renseignez votre nom et celui de votre marque.');
  });

  it('tells what is missing in the order of the mockup, then lets the form go', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/inscription' });
    const button = screen.getByRole('button', { name: 'Créer mon compte' });

    await user.type(screen.getByLabelText('Prénom et nom'), 'Inès Morel');
    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    expect(button).toHaveAccessibleDescription('Saisissez une adresse e-mail complète.');

    await user.type(screen.getByLabelText('E-mail professionnel'), 'ines@atelier-morel.fr');
    expect(button).toHaveAccessibleDescription('Le mot de passe doit respecter les trois règles.');

    await user.type(screen.getByLabelText('Mot de passe'), 'Atelier2026');
    expect(button).toHaveAccessibleDescription('Acceptez les conditions pour continuer.');

    await user.click(screen.getByRole('checkbox'));
    expect(button).toBeEnabled();
    expect(button).not.toHaveAccessibleDescription();
  });

  it('ticks the rules of the password as they are met', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/inscription' });
    const password = screen.getByLabelText('Mot de passe');
    const tickedRules = () =>
      screen.getAllByRole('listitem').filter((item) => item.querySelector('svg') !== null);

    expect(password).toHaveAccessibleDescription('8 caractères minimum un chiffre une majuscule');
    expect(tickedRules()).toHaveLength(0);

    await user.type(password, 'Atelier');
    expect(tickedRules().map((item) => item.textContent)).toEqual(['une majuscule']);

    await user.type(password, '26');
    expect(tickedRules()).toHaveLength(3);
  });

  it('creates the account, keeps the session and opens the accounts page', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(apiUrl('/auth/signup'), async ({ request }) => {
        bodies.push(await request.clone().json());
        return undefined;
      }),
    );

    const { history } = await signUp({ name: ' Inès Morel ', workspaceName: 'Atelier Morel ' });

    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(bodies).toEqual([
      {
        name: 'Inès Morel',
        email: 'ines@atelier-morel.fr',
        password: 'Atelier2026',
        workspace_name: 'Atelier Morel',
      },
    ]);
    expect(sessionStore.getState().session?.workspace.name).toBe('Atelier Morel');
  });

  it('marks the address that another account uses, until it changes', async () => {
    const { user } = await signUp({ email: 'camille@maisonlumen.fr' });
    const email = screen.getByLabelText('E-mail professionnel');

    await waitFor(() => {
      expect(email).toHaveAccessibleDescription(
        'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez-en une autre.',
      );
    });
    expect(email).toHaveFocus();
    expect(email).toHaveAttribute('aria-invalid', 'true');

    await user.clear(email);
    await user.type(email, 'camille@lumen.fr');

    expect(email).not.toHaveAttribute('aria-invalid');
  });

  it('tells the wait after too many sign-ups', async () => {
    server.use(
      http.post(apiUrl('/auth/signup'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '3600' } },
        ),
      ),
    );

    await signUp();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 60 minutes.',
    );
  });

  it('tells the server does not answer when it fails', async () => {
    server.use(
      http.post(apiUrl('/auth/signup'), () =>
        HttpResponse.json({ title: 'Service Unavailable', status: 503 }, { status: 503 }),
      ),
    );

    const { history } = await signUp();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(history.location.pathname).toBe('/inscription');
  });

  it('marks the fields that the API refused', async () => {
    server.use(
      http.post(apiUrl('/auth/signup'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'workspace_name', code: 'blank_name', message: 'Blank.' }],
          },
          { status: 422 },
        ),
      ),
    );

    await signUp();

    await waitFor(() => {
      expect(
        screen.getByLabelText('Nom de votre marque ou entreprise'),
      ).toHaveAccessibleDescription('Renseignez votre nom et celui de votre marque.');
    });
  });
});
