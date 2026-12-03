import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';

/** Bodies that reached `POST /auth/login`, in order. */
type SentBodies = unknown[];

/**
 * Records the bodies sent to the sign-in, which the mocks of the API still answer.
 *
 * @returns The bodies, filled as the requests leave.
 */
function recordLoginBodies(): SentBodies {
  const bodies: SentBodies = [];
  server.use(
    http.post(apiUrl('/auth/login'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
  );
  return bodies;
}

/**
 * Opens the sign-in page, fills the form and sends it.
 *
 * @param params The address and the password to type.
 * @returns The user of the test and the history of the app.
 */
async function signIn({ email, password }: { email: string; password: string }) {
  const user = userEvent.setup();
  const view = await renderApp({ path: '/connexion' });
  await user.type(screen.getByLabelText('Adresse e-mail'), email);
  await user.type(screen.getByLabelText('Mot de passe'), password);
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
  return { user, ...view };
}

describe('LoginPage', () => {
  it('shows the texts of the Login mockup, without violation', async () => {
    const { container } = await renderApp({ path: '/connexion' });

    expect(screen.getByRole('heading', { level: 1, name: 'Se connecter' })).toBeInTheDocument();
    expect(screen.getByText('Content de vous revoir.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Fanal' })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }),
    ).toBeChecked();
    expect(screen.getByText('Pas encore de compte ?')).toBeInTheDocument();
    expect(screen.queryByText('Continuer avec Google')).not.toBeInTheDocument();
    expect(document.title).toBe('Fanal, connexion');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('links to the password reset and to the sign-up', async () => {
    await renderApp({ path: '/connexion' });

    expect(screen.getByRole('link', { name: 'Mot de passe oublié ?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
  });

  it('asks for the address and the password before sending anything', async () => {
    const bodies = recordLoginBodies();
    const user = userEvent.setup();
    await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    const email = screen.getByLabelText('Adresse e-mail');
    expect(email).toHaveAccessibleDescription('Saisissez votre adresse e-mail.');
    expect(email).toHaveFocus();
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      'Saisissez votre mot de passe.',
    );
    expect(bodies).toEqual([]);
  });

  it('tells the end of the address is missing, then clears it once typed', async () => {
    const { user } = await signIn({ email: 'camille@maisonlumen', password: 'Lanterne2026' });
    const email = screen.getByLabelText('Adresse e-mail');

    expect(email).toHaveAccessibleDescription(
      'Il manque la fin de l’adresse, par exemple .fr ou .com.',
    );

    await user.type(email, '.fr');

    expect(email).not.toHaveAttribute('aria-invalid');
  });

  it('signs in, keeps the session and opens the dashboard', async () => {
    const bodies = recordLoginBodies();
    const { history } = await signIn({
      email: ' Camille@MaisonLumen.fr ',
      password: 'Lanterne2026',
    });

    await waitFor(() => {
      expect(history.location.pathname).toBe('/');
    });
    expect(bodies).toEqual([
      { email: 'Camille@MaisonLumen.fr', password: 'Lanterne2026', remember: true },
    ]);
    expect(sessionStore.getState().session?.user.name).toBe('Camille Roux');
  });

  it('sends remember: false once the box is unticked', async () => {
    const bodies = recordLoginBodies();
    const user = userEvent.setup();
    await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }));
    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026{Enter}');

    await waitFor(() => {
      expect(bodies).toEqual([
        { email: 'camille@maisonlumen.fr', password: 'Lanterne2026', remember: false },
      ]);
    });
  });

  it('tells a wrong password, and stays on the page', async () => {
    const { history } = await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Adresse e-mail ou mot de passe incorrect.',
    );
    expect(history.location.pathname).toBe('/connexion');
    expect(sessionStore.getState().session).toBeNull();
  });

  it('forgets the error once sent again', async () => {
    const { user } = await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });
    await screen.findByRole('alert');

    await user.type(screen.getByLabelText('Mot de passe'), '2026');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('tells the wait after too many attempts', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '540' } },
        ),
      ),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 9 minutes.',
    );
  });

  it('tells the server does not answer when the network is lost', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => HttpResponse.error()));

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('marks the field that the API refused', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'password', code: 'string_too_long', message: 'Too long.' }],
          },
          { status: 422 },
        ),
      ),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    const password = screen.getByLabelText('Mot de passe');
    await waitFor(() => {
      expect(password).toHaveAccessibleDescription(
        'Raccourcissez le mot de passe : 256 caractères au plus.',
      );
    });
    expect(password).toHaveFocus();
  });

  it('disables its button while the sign-in is on its way', async () => {
    let answer: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/auth/login'), async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return HttpResponse.json({ status: 401 }, { status: 401 });
      }),
    );

    await signIn({ email: 'camille@maisonlumen.fr', password: 'Lanterne2026' });

    const button = screen.getByRole('button', { name: 'Se connecter' });
    await waitFor(() => {
      expect(button).toBeDisabled();
    });
    answer();
    await waitFor(() => {
      expect(button).toBeEnabled();
    });
  });
});
