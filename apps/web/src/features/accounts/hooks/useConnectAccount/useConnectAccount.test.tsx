import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { accountsQueryOptions } from '../../../../api/accounts';
import { ToastProvider } from '../../../../components/ToastProvider/ToastProvider';
import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { mockAccountsState } from '../../../../mocks/accounts/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openDemoAdminTestSession, openTestSession } from '../../../../test/session';
import { useConnectAccount } from './useConnectAccount';

/** Sentence of the API that refuses to change the networks to the shared account of the demo. */
const DEMO_REFUSAL =
  'Compte de démonstration partagé : les réseaux connectés ne se changent pas. Rien n’est changé.';

/** Parameters of the buttons of the tests. */
interface ButtonProps {
  /** Called when the demo refuses the connection. */
  onLocked?: () => void;
}

/** Button that connects a YouTube account with the hook, and waits while it does. */
function ConnectButton({ onLocked }: ButtonProps) {
  const { connect, isConnecting } = useConnectAccount({ onLocked });
  return (
    <button
      type="button"
      disabled={isConnecting}
      onClick={() => {
        void connect('youtube');
      }}
    >
      Connecter YouTube
    </button>
  );
}

/** Button that reconnects the TikTok account of the mocks with the hook. */
function ReconnectButton({ onLocked }: ButtonProps) {
  const { reconnect, isConnecting } = useConnectAccount({ onLocked });
  return (
    <button
      type="button"
      disabled={isConnecting}
      onClick={() => {
        void reconnect(MOCK_SOCIAL_ACCOUNTS.tiktok);
      }}
    >
      Reconnecter TikTok
    </button>
  );
}

/**
 * Renders the buttons on the accounts page, inside the toasts of the app, with the accounts read.
 *
 * @param props What to do when the demo refuses the connection.
 * @returns The render result with the router, and the client of the data layer.
 */
async function renderButton({ onLocked }: ButtonProps = {}) {
  const queryClient = createTestQueryClient();
  await queryClient.query(accountsQueryOptions());
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <ConnectButton onLocked={onLocked} />
        <ReconnectButton onLocked={onLocked} />
      </ToastProvider>
    ),
    path: '/comptes',
    queryClient,
  });
  return { ...view, queryClient };
}

/**
 * Returns the region of the toasts.
 *
 * @returns The region « Notifications ».
 */
function toasts() {
  return screen.getByRole('region', { name: 'Notifications' });
}

describe('useConnectAccount', () => {
  beforeEach(() => {
    openTestSession();
  });

  it('follows the network back to the accounts page, and reads the accounts again', async () => {
    const { router, queryClient } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Connecter YouTube' }));

    await waitFor(() => {
      expect(router.state.location.search).toHaveProperty('connecte');
    });
    expect(router.state.location.pathname).toBe('/comptes');
    const added = mockAccountsState.accounts.at(-1);
    expect(added).toMatchObject({ network: 'youtube', handle: '@maisonlumen' });
    expect(router.state.location.search).toEqual({ connecte: added?.id });
    expect(queryClient.getQueryState(accountsQueryOptions().queryKey)?.isInvalidated).toBe(true);
    expect(screen.getByRole('button', { name: 'Connecter YouTube' })).toBeEnabled();
  });

  it('waits while the connection starts', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(apiUrl('/accounts/connect/{network}'), async () => {
        await gate;
        return undefined;
      }),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Connecter YouTube' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Connecter YouTube' })).toBeDisabled();
    });
    release();
    await waitFor(() => {
      expect(router.state.location.search).toHaveProperty('connecte');
    });
  });

  it('offers to try again when the API cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.post(apiUrl('/accounts/connect/{network}'), () => HttpResponse.error(), { once: true }),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Connecter YouTube' }));

    const toast = await within(toasts()).findByText(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    expect(toast).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connecter YouTube' })).toBeEnabled();
    expect(router.state.location.search).toEqual({});
    await userEvent.click(within(toasts()).getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(router.state.location.search).toHaveProperty('connecte');
    });
  });

  it('tells a connection that the API refuses, and stays on the page', async () => {
    server.use(
      http.post(apiUrl('/accounts/connect/{network}'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/role-not-allowed',
            title: 'Role not allowed',
            status: 403,
          },
          { status: 403, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Connecter YouTube' }));

    expect(
      await within(toasts()).findByText('Le compte n’a pas pu être connecté. Réessayez.'),
    ).toBeInTheDocument();
    expect(within(toasts()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connecter YouTube' })).toBeEnabled();
    expect(router.state.location.search).toEqual({});
    expect(mockAccountsState.accounts).toHaveLength(MOCK_ACCOUNTS.length);
  });

  it('follows the network back after a reconnection, and reads the accounts again', async () => {
    const { router, queryClient } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Reconnecter TikTok' }));

    await waitFor(() => {
      expect(router.state.location.search).toEqual({ reconnecte: MOCK_SOCIAL_ACCOUNTS.tiktok });
    });
    expect(queryClient.getQueryState(accountsQueryOptions().queryKey)?.isInvalidated).toBe(true);
    expect(screen.getByRole('button', { name: 'Reconnecter TikTok' })).toBeEnabled();
  });

  it('offers to try the reconnection again when the API cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.post(apiUrl('/accounts/{account_id}/reconnect'), () => HttpResponse.error(), {
        once: true,
      }),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Reconnecter TikTok' }));
    await userEvent.click(await within(toasts()).findByRole('button', { name: 'Réessayer' }));

    await waitFor(() => {
      expect(router.state.location.search).toEqual({ reconnecte: MOCK_SOCIAL_ACCOUNTS.tiktok });
    });
  });

  it('tells a reconnection that the API refuses', async () => {
    server.use(
      http.post(apiUrl('/accounts/{account_id}/reconnect'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/account-not-found',
            title: 'Account not found',
            status: 404,
          },
          { status: 404, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const { router } = await renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Reconnecter TikTok' }));

    expect(
      await within(toasts()).findByText('Le compte n’a pas pu être reconnecté. Réessayez.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reconnecter TikTok' })).toBeEnabled();
    expect(router.state.location.search).toEqual({});
  });

  it.each(['Connecter YouTube', 'Reconnecter TikTok'])(
    'tells why the demo refuses « %s », and changes nothing',
    async (name) => {
      await openDemoAdminTestSession();
      const accounts = structuredClone(mockAccountsState.accounts);
      const onLocked = vi.fn();
      const { router } = await renderButton({ onLocked });

      await userEvent.click(screen.getByRole('button', { name }));

      expect(await within(toasts()).findByText(DEMO_REFUSAL)).toBeInTheDocument();
      expect(within(toasts()).getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
      expect(onLocked).toHaveBeenCalledOnce();
      expect(router.state.location.search).toEqual({});
      expect(mockAccountsState.accounts).toEqual(accounts);
      expect(screen.getByRole('button', { name })).toBeEnabled();
    },
  );
});
