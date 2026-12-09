import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { MOCK_GOOGLE_SIGN_UP } from '../../../mocks/auth/constants';
import { mockAuthState } from '../../../mocks/auth/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';

/** Route of the step of the sign-up with Google. */
const ROUTE = apiUrl('/auth/google/signup');

/** Address of the step of the sign-up with Google in the app. */
const PAGE_PATH = '/inscription/google';

/** Message of an expired sign-up with Google. */
const EXPIRED = 'Votre connexion avec Google a expiré. Recommencez depuis la page de connexion.';

/** Message of a request that the API failed or never received. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

/** Name of the box of the terms. */
const TERMS = 'J’accepte les conditions d’utilisation et la politique de confidentialité.';

/**
 * Opens the step, waiting for the address of Google.
 *
 * @returns The user of the test and the view of the app.
 */
async function openStep() {
  const user = userEvent.setup();
  const view = await renderApp({ path: PAGE_PATH });
  await screen.findByText('jade.morel@gmail.com');
  return { user, ...view };
}

/**
 * Opens the step on a lost network, waiting for « Réessayer ».
 *
 * @returns The user of the test and the view of the app.
 */
async function openUnreachable() {
  server.use(http.get(ROUTE, () => HttpResponse.error()));
  const user = userEvent.setup();
  const view = await renderApp({ path: PAGE_PATH });
  await screen.findByRole('button', { name: 'Réessayer' });
  return { user, ...view };
}

describe('GoogleSignupPage', () => {
  it('shows the texts of the decision of #135, without violation', async () => {
    const { container } = await openStep();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Finir votre inscription' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Votre adresse Google n’a pas encore de compte Fanal. Il reste une étape.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Jade Morel')).toBeInTheDocument();
    expect(screen.queryByLabelText('Prénom et nom')).toBeNull();
    expect(screen.getByLabelText('Nom de votre marque ou entreprise')).toHaveAccessibleDescription(
      'Il devient le nom de votre espace de travail. Vous pourrez le changer.',
    );
    expect(screen.getByRole('checkbox', { name: TERMS })).not.toBeChecked();
    expect(
      screen.getByText('Vous avez déjà un compte avec une autre adresse ?'),
    ).toBeInTheDocument();
    expect(document.title).toBe('Fanal, finir votre inscription');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leads back to the sign-in to change the account, and from the last line', async () => {
    await openStep();

    expect(screen.getByRole('link', { name: 'Changer de compte' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    const legalLinks = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(legalLinks.getByRole('link', { name: 'Mentions légales' })).toBeInTheDocument();
  });

  it('waits for the brand, then for the terms, under the disabled button', async () => {
    const { user } = await openStep();
    const button = screen.getByRole('button', { name: 'Créer mon compte' });

    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Renseignez le nom de votre marque.');

    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    expect(button).toHaveAccessibleDescription('Acceptez les conditions pour continuer.');

    await user.click(screen.getByRole('checkbox', { name: TERMS }));
    expect(button).toBeEnabled();
    expect(button).not.toHaveAccessibleDescription();
  });

  it('asks the name when Google gave none, with both names in the blocker', async () => {
    mockAuthState.googleSignUp = { email: 'sans.nom@gmail.com', name: null };
    const user = userEvent.setup();
    await renderApp({ path: PAGE_PATH });
    const name = await screen.findByLabelText('Prénom et nom');
    const button = screen.getByRole('button', { name: 'Créer mon compte' });

    expect(button).toHaveAccessibleDescription('Renseignez votre nom et celui de votre marque.');

    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    expect(button).toHaveAccessibleDescription('Renseignez votre nom et celui de votre marque.');

    await user.type(name, 'Inès Morel');
    await user.click(screen.getByRole('checkbox', { name: TERMS }));
    await user.click(button);

    await waitFor(() => {
      expect(sessionStore.getState().session?.user.name).toBe('Inès Morel');
    });
  });

  it('creates the account without a password, opens its session and the accounts page', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(ROUTE, async ({ request }) => {
        bodies.push(await request.clone().json());
        return undefined;
      }),
    );
    const { user, history } = await openStep();

    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), ' Atelier Morel ');
    await user.click(screen.getByRole('checkbox', { name: TERMS }));
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/comptes');
    });
    expect(bodies).toEqual([{ workspace_name: 'Atelier Morel', accept_terms: true }]);
    expect(sessionStore.getState().session?.workspace).toMatchObject({
      name: 'Atelier Morel',
      role: 'admin',
    });
    const account = mockAuthState.accounts.find((item) => item.email === 'jade.morel@gmail.com');
    expect(account?.password).toBe('');
  });

  it('says « Création du compte… » while the account is created', async () => {
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(ROUTE, async () => {
        await released;
        return undefined;
      }),
    );
    const { user } = await openStep();
    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    await user.click(screen.getByRole('checkbox', { name: TERMS }));

    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    const button = await screen.findByRole('button', { name: 'Création du compte…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    release();
  });

  it('shows the way back to the sign-in instead of the form when the sign-up expired', async () => {
    mockAuthState.googleSignUp = undefined;
    await renderApp({ path: PAGE_PATH });

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.queryByRole('button', { name: 'Créer mon compte' })).toBeNull();
    expect(screen.queryByText('Changer de compte')).toBeNull();
  });

  it('replaces the form when the sign-up expires while it is filled', async () => {
    const { user } = await openStep();
    mockAuthState.googleSignUp = undefined;

    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    await user.click(screen.getByRole('checkbox', { name: TERMS }));
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByLabelText('Nom de votre marque ou entreprise')).toBeNull();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('keeps the form and says the server does not answer on a lost network', async () => {
    const { user } = await openStep();
    server.use(http.post(ROUTE, () => HttpResponse.error()));

    await user.type(screen.getByLabelText('Nom de votre marque ou entreprise'), 'Atelier Morel');
    await user.click(screen.getByRole('checkbox', { name: TERMS }));
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(UNREACHABLE);
    expect(screen.getByLabelText('Nom de votre marque ou entreprise')).toHaveValue('Atelier Morel');
  });

  it('says the server does not answer, without a form, when the address cannot be read', async () => {
    server.use(http.get(ROUTE, () => HttpResponse.error()));
    await renderApp({ path: PAGE_PATH });

    expect(await screen.findByRole('alert')).toHaveTextContent(UNREACHABLE);
    expect(screen.queryByRole('button', { name: 'Créer mon compte' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('reads the address again on « Réessayer », busy meanwhile, then shows the form', async () => {
    const { user } = await openUnreachable();
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get(ROUTE, async () => {
        await released;
        return HttpResponse.json(MOCK_GOOGLE_SIGN_UP);
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    const button = screen.getByRole('button', { name: 'Réessayer' });
    await waitFor(() => {
      expect(button).toHaveAttribute('aria-busy', 'true');
    });
    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);

    release();

    expect(await screen.findByText('jade.morel@gmail.com')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    expect(screen.getByLabelText('Nom de votre marque ou entreprise')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Finir votre inscription' }),
    ).toHaveFocus();
  });

  it('keeps the callout and the focus on « Réessayer » while the server still does not answer', async () => {
    const { user } = await openUnreachable();
    const button = screen.getByRole('button', { name: 'Réessayer' });

    await user.click(button);

    await waitFor(() => {
      expect(button).not.toHaveAttribute('aria-busy', 'true');
    });
    expect(screen.getByRole('alert')).toHaveTextContent(UNREACHABLE);
    expect(button).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Créer mon compte' })).toBeNull();
  });

  it('leads back to the sign-in when the new read finds the sign-up expired', async () => {
    const { user } = await openUnreachable();
    mockAuthState.googleSignUp = undefined;
    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(EXPIRED);
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Finir votre inscription' }),
    ).toHaveFocus();
  });

  it('opens the server error page when the new read fails on the server', async () => {
    const { user } = await openUnreachable();
    server.use(
      http.get(ROUTE, () => HttpResponse.json({ title: 'Internal Server Error' }, { status: 500 })),
    );

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });

  it('keeps the title out of focus when the step opens', async () => {
    await openStep();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Finir votre inscription' }),
    ).not.toHaveFocus();
  });
});
