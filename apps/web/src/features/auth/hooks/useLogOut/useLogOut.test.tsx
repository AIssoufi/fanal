import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import { mockAuthState } from '../../../../mocks/auth/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { signInWithMocks } from '../../../../test/session';
import { type LogOutParams, useLogOut } from './useLogOut';

/** Button that signs out with the hook, and tells while it does. */
function LogOutButton({ to }: LogOutParams) {
  const { logOut, isLoggingOut } = useLogOut();
  return (
    <button type="button" disabled={isLoggingOut} onClick={() => void logOut({ to })}>
      Se déconnecter
    </button>
  );
}

/**
 * Renders the button on the profile page, inside the toasts of the app, for a signed-in user.
 *
 * @returns The render result with the router, and the client of the data layer.
 */
async function renderSignedIn() {
  await signInWithMocks();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(['profile'], { name: 'Camille Roux' });
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <LogOutButton />
      </ToastProvider>
    ),
    path: '/profil',
    queryClient,
  });
  return { ...view, queryClient };
}

describe('useLogOut', () => {
  it('closes the session of the API, opens the sign-in page and forgets the session', async () => {
    const user = userEvent.setup();
    const { router, queryClient } = await renderSignedIn();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().session).toBeNull();
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(queryClient.getQueryData(['profile'])).toBeUndefined();
    expect(mockAuthState.cookie).toBeUndefined();
    expect(mockAuthState.refreshTokens.get('mock-refresh-1')?.status).toBe('closed');
  });

  it('opens the page it is asked for, the sign-up page of « Créer mon compte »', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    const view = await renderWithRouter({
      ui: <LogOutButton to="/inscription" />,
      path: '/profil',
    });

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(view.router.state.location.pathname).toBe('/inscription');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('forgets the draft of the editor, even unsaved', async () => {
    const user = userEvent.setup();
    await renderSignedIn();
    composeDraftStore.getState().startDraft({ ownerId: 'camille' });
    composeDraftStore.getState().changeBody('Pas encore enregistré');

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(composeDraftStore.getState().draft).toBeNull();
    });
    expect(sessionStorage.getItem('fanal-compose-draft')).not.toContain('Pas encore');
  });

  it('keeps the draft of the editor when the sign-out fails', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 503 })));
    await renderSignedIn();
    composeDraftStore.getState().startDraft({ ownerId: 'camille' });
    composeDraftStore.getState().changeBody('Toujours là');

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
    expect(composeDraftStore.getState().draft?.body).toBe('Toujours là');
  });

  it('replaces the page in the history, so that "back" does not open it again', async () => {
    const user = userEvent.setup();
    const { router } = await renderSignedIn();
    const historyLength = router.history.length;

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(router.history.length).toBe(historyLength);
  });

  it('keeps the session when the API cannot be reached, and offers to try again', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/auth/logout'), () => HttpResponse.error()));
    const { router } = await renderSignedIn();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(
      await screen.findByText('Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.'),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profil');
    expect(sessionStore.getState().session).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeEnabled();

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('keeps the session when the API fails', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/auth/logout'), () => new HttpResponse(null, { status: 503 })));
    const { router } = await renderSignedIn();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profil');
    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('disables the button while the sign-out is on its way', async () => {
    const user = userEvent.setup();
    let answer: () => void = () => undefined;
    server.use(
      http.post(
        apiUrl('/auth/logout'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(new HttpResponse(null, { status: 204 }));
            };
          }),
      ),
    );
    await renderSignedIn();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
    answer();
    await waitFor(() => {
      expect(sessionStore.getState().session).toBeNull();
    });
  });

  it('signs out without toasts outside their provider', async () => {
    const user = userEvent.setup();
    await signInWithMocks();
    const { router } = await renderWithRouter({ ui: <LogOutButton />, path: '/profil' });

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
  });
});
