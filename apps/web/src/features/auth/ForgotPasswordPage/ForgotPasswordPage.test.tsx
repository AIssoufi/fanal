import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { logIn, requestPasswordReset } from '../../../api/auth';
import { sessionStore } from '../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { mockAuthState } from '../../../mocks/auth/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openTestSession } from '../../../test/session';

/** Address of the reset page opened by the first link that the mocks hand out. */
const FIRST_LINK_PATH = '/mot-de-passe-oublie?jeton=mock-reset-1';

/** Message of a link that no longer works. */
const INVALID_LINK =
  'Ce lien n’est plus valable\u00a0: il a expiré ou a déjà servi. Demandez-en un nouveau.';

/**
 * Makes the request for a link answer 429, as the API past its limit.
 *
 * @param retryAfter Seconds of `Retry-After`.
 */
function refuseRequests(retryAfter: string) {
  server.use(
    http.post(apiUrl('/auth/password-reset'), () =>
      HttpResponse.json(
        { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
        {
          status: 429,
          headers: { 'Content-Type': 'application/problem+json', 'Retry-After': retryAfter },
        },
      ),
    ),
  );
}

/**
 * Opens the request of a link, types an address and sends it.
 *
 * @param email Address to type.
 * @returns The user of the test and the view of the app.
 */
async function requestLink(email: string) {
  const user = userEvent.setup();
  const view = await renderApp({ path: '/mot-de-passe-oublie' });
  await user.type(screen.getByLabelText('Adresse e-mail'), email);
  await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
  return { user, ...view };
}

/**
 * Types the new password and its confirmation.
 *
 * @param params The user and the two values.
 */
async function typeNewPassword({
  user,
  password,
  confirmation,
}: {
  user: UserEvent;
  password: string;
  confirmation: string;
}) {
  await user.type(screen.getByLabelText('Nouveau mot de passe'), password);
  await user.type(screen.getByLabelText('Confirmer le mot de passe'), confirmation);
}

/**
 * Opens the page of the first link of the demo account, once its address is shown.
 *
 * @returns The user of the test and the view of the app.
 */
async function openDemoLink() {
  await requestPasswordReset({ email: DEMO_ACCOUNT.email });
  const user = userEvent.setup();
  const view = await renderApp({ path: FIRST_LINK_PATH });
  await screen.findByText('Pour le compte camille@maisonlumen.fr');
  return { user, ...view };
}

describe('ForgotPasswordPage, request of a link', () => {
  it('shows the texts of the ForgotPassword mockup, without violation', async () => {
    const { container } = await renderApp({ path: '/mot-de-passe-oublie' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mot de passe oublié' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Indiquez l’adresse de votre compte. Nous vous envoyons un lien pour choisir un nouveau ' +
          'mot de passe.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('link', { name: 'Fanal, retour à la connexion' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
    expect(document.title).toBe('Fanal, mot de passe oublié');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('opens from "Mot de passe oublié ?" of the sign-in page', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/connexion' });

    await user.click(screen.getByRole('link', { name: 'Mot de passe oublié\u00a0?' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mot de passe oublié' }),
    ).toBeInTheDocument();
    expect(history.location.pathname).toBe('/mot-de-passe-oublie');
  });

  it('checks the address before sending, with the messages of the sign-in', async () => {
    await requestLink('camille@maisonlumen');

    expect(
      await screen.findByText('Il manque la fin de l’adresse, par exemple .fr ou .com.'),
    ).toBeInTheDocument();
    expect(mockAuthState.resetLinks.has('mock-reset-1')).toBe(false);
  });

  it('asks for the address when it is empty', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/mot-de-passe-oublie' });

    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await screen.findByText('Saisissez votre adresse e-mail.')).toBeInTheDocument();
    expect(screen.getByLabelText('Adresse e-mail')).toHaveFocus();
  });

  it('tells the e-mail is on its way, and focuses the new title, without violation', async () => {
    const { container } = await requestLink(' Camille@MaisonLumen.fr ');

    const title = await screen.findByRole('heading', {
      level: 1,
      name: 'Vérifiez votre boîte mail',
    });
    expect(title).toHaveFocus();
    expect(
      screen.getByText(
        'Si un compte existe pour Camille@MaisonLumen.fr, un lien vient d’être envoyé. Il reste ' +
          'valable une heure. Pensez à regarder dans les courriers indésirables.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells the same for an address without an account', async () => {
    await requestLink('personne@maisonlumen.fr');

    expect(
      await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' }),
    ).toBeInTheDocument();
    expect(mockAuthState.resetLinks.has('mock-reset-1')).toBe(false);
  });

  it('sends the link again, which replaces the first one', async () => {
    const { user } = await requestLink('camille@maisonlumen.fr');
    await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' });

    await user.click(screen.getByRole('button', { name: 'Renvoyer le lien' }));

    expect(await screen.findByRole('button', { name: 'Lien renvoyé' })).toBeEnabled();
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('replaced');
    expect(mockAuthState.resetLinks.get('mock-reset-2')?.status).toBe('active');
  });

  it('tells the wait when the API refuses a new link', async () => {
    const { user } = await requestLink('camille@maisonlumen.fr');
    await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' });
    refuseRequests('2400');

    await user.click(screen.getByRole('button', { name: 'Renvoyer le lien' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 40 minutes.',
    );
    expect(screen.getByRole('button', { name: 'Renvoyer le lien' })).toBeEnabled();
  });

  it('tells the wait when the API refuses the first request', async () => {
    refuseRequests('90');

    await requestLink('camille@maisonlumen.fr');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop de tentatives. Réessayez dans 2 minutes.',
    );
    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' })).toBeInTheDocument();
  });

  it('tells the server does not answer, and keeps the address', async () => {
    server.use(http.post(apiUrl('/auth/password-reset'), () => HttpResponse.error()));

    await requestLink('camille@maisonlumen.fr');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('camille@maisonlumen.fr');
  });
});

describe('ForgotPasswordPage, link of the e-mail', () => {
  it('names the account of the link, without violation', async () => {
    const { container } = await openDemoLink();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Nouveau mot de passe' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('8 caractères minimum, dont un chiffre et une majuscule'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toBeInTheDocument();
    expect(document.title).toBe('Fanal, mot de passe oublié');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells a confirmation that differs, and waits for both rules', async () => {
    const { user } = await openDemoLink();

    await typeNewPassword({ user, password: 'Phare2027', confirmation: 'Phare' });

    expect(screen.getByLabelText('Confirmer le mot de passe')).toHaveAccessibleDescription(
      'Les deux mots de passe ne sont pas identiques.',
    );
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeDisabled();

    await user.type(screen.getByLabelText('Confirmer le mot de passe'), '2027');

    expect(
      screen.queryByText('Les deux mots de passe ne sont pas identiques.'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeEnabled();
  });

  it('keeps the button disabled while the password breaks a rule', async () => {
    const { user } = await openDemoLink();

    await typeNewPassword({ user, password: 'phare2027', confirmation: 'phare2027' });

    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeDisabled();
  });

  it('saves the new password, which then signs in, and focuses the last title', async () => {
    openTestSession();
    const { user, history, container } = await openDemoLink();
    await typeNewPassword({ user, password: 'Phare2027', confirmation: 'Phare2027' });

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    const title = await screen.findByRole('heading', { level: 1, name: 'Mot de passe modifié' });
    expect(title).toHaveFocus();
    expect(
      screen.getByText(
        'Vous pouvez vous connecter avec votre nouveau mot de passe. Les autres appareils ' +
          'connectés ont été déconnectés.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Retour à la connexion' })).not.toBeInTheDocument();
    expect(sessionStore.getState().session).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
    await expect(
      logIn({ email: DEMO_ACCOUNT.email, password: 'Phare2027', remember: false }),
    ).resolves.toMatchObject({ user: { email: DEMO_ACCOUNT.email } });

    await user.click(screen.getByRole('link', { name: 'Se connecter' }));

    await waitFor(() => {
      expect(history.location.pathname).toBe('/connexion');
    });
  });

  it('asks for a new link when the link no longer works, without violation', async () => {
    const { container } = await renderApp({ path: '/mot-de-passe-oublie?jeton=mock-reset-9' });

    expect((await screen.findByRole('alert')).textContent).toContain(INVALID_LINK);
    const title = screen.getByRole('heading', { level: 1, name: 'Mot de passe oublié' });
    expect(title).toHaveFocus();
    expect(screen.getByLabelText('Adresse e-mail')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('sends a new link from there', async () => {
    const user = userEvent.setup();
    await renderApp({ path: '/mot-de-passe-oublie?jeton=mock-reset-9' });
    await screen.findByRole('alert');

    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr');
    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(
      await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' }),
    ).toBeInTheDocument();
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
  });

  it('asks for a new link when the link stops working before the password is saved', async () => {
    const { user } = await openDemoLink();
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    await typeNewPassword({ user, password: 'Phare2027', confirmation: 'Phare2027' });

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect((await screen.findByRole('alert')).textContent).toContain(INVALID_LINK);
    expect(screen.getByRole('heading', { level: 1, name: 'Mot de passe oublié' })).toHaveFocus();
    expect(mockAuthState.accounts[0]?.password).toBe(DEMO_ACCOUNT.password);
  });

  it('puts a password that the API refuses on its field', async () => {
    const { user } = await openDemoLink();
    server.use(
      http.post(apiUrl('/auth/password-reset/confirm'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'password', code: 'password_rules' }],
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    await typeNewPassword({ user, password: 'Phare2027', confirmation: 'Phare2027' });

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect(
      await screen.findByText('Le mot de passe doit respecter les trois règles.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveFocus();
  });

  it('tells the server does not answer when saving', async () => {
    const { user } = await openDemoLink();
    server.use(http.post(apiUrl('/auth/password-reset/confirm'), () => HttpResponse.error()));
    await typeNewPassword({ user, password: 'Phare2027', confirmation: 'Phare2027' });

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(screen.getByRole('heading', { name: 'Nouveau mot de passe' })).toBeInTheDocument();
  });

  it('keeps the form without the account when the link cannot be read', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    server.use(http.post(apiUrl('/auth/password-reset/check'), () => HttpResponse.error()));

    await renderApp({ path: FIRST_LINK_PATH });

    expect(screen.getByRole('heading', { name: 'Nouveau mot de passe' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText('Nouveau mot de passe')).toBeEnabled();
    });
    expect(screen.queryByText(/Pour le compte/)).not.toBeInTheDocument();
  });

  it('opens the server error page when the API fails reading the link', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset/check'), () =>
        HttpResponse.json({ title: 'Internal Server Error' }, { status: 500 }),
      ),
    );

    await renderApp({ path: FIRST_LINK_PATH });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });

  it('starts again on the request of a link with an empty token', async () => {
    await renderApp({ path: '/mot-de-passe-oublie?jeton=' });

    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
