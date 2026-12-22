import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { ACCOUNTS_QUERY_KEY } from '../../../api/constants';
import type { AccountListResponse, AccountResponse } from '../../../api/types';
import { MOCK_ACCOUNTS } from '../../../mocks/accounts/constants';
import { mockAccountsState } from '../../../mocks/accounts/state';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { createQueryWrapper, createTestQueryClient } from '../../../test/query';
import { openTestSession } from '../../../test/session';
import { AccountSettingsDialog, type AccountSettingsDialogProps } from './AccountSettingsDialog';

/**
 * Returns the Facebook page of Maison Lumen, with the settings of the AccountSettings mockup.
 *
 * @returns The account of the mocks.
 */
function findFacebook(): AccountResponse {
  const account = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
  if (!account) {
    throw new Error('The mocks have no Facebook account.');
  }
  return account;
}

/** Facebook page of Maison Lumen, of the AccountSettings mockup. */
const FACEBOOK = findFacebook();

/**
 * Renders the dialog of the Facebook page, open, with a session on the mocks.
 *
 * @param props Props that change.
 * @returns The query client and the close callback.
 */
function renderDialog(props: AccountSettingsDialogProps = {}) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY, { items: [...MOCK_ACCOUNTS] });
  const onClose = vi.fn();
  const { container } = render(
    <AccountSettingsDialog open account={FACEBOOK} onClose={onClose} {...props} />,
    { wrapper: createQueryWrapper(queryClient) },
  );
  return { container, queryClient, onClose };
}

/**
 * Returns the dialog « Paramètres du compte ».
 *
 * @returns The dialog.
 */
function dialog() {
  return screen.getByRole('dialog', { name: 'Paramètres du compte' });
}

/**
 * Returns the message at the bottom of the dialog.
 *
 * @returns The status « Modifications enregistrées », empty before a save.
 */
function savedStatus() {
  return within(dialog()).getByRole('status');
}

/**
 * Returns the name of an account in the cache of the accounts.
 *
 * @param queryClient Client of the test.
 * @returns The name of the Facebook page, as the cache holds it.
 */
function cachedName(queryClient: QueryClient): string | undefined {
  const list = queryClient.getQueryData<AccountListResponse>(ACCOUNTS_QUERY_KEY);
  return list?.items.find(({ id }) => id === FACEBOOK.id)?.display_name;
}

describe('AccountSettingsDialog', () => {
  it('shows the account and its settings, as the mockup', async () => {
    const { container } = renderDialog();

    const settings = dialog();
    expect(settings).toHaveAccessibleDescription('Facebook · Maison Lumen · @maisonlumen');
    expect(within(settings).getByText('f')).toBeInTheDocument();
    const name = within(settings).getByRole('textbox', { name: 'Nom affiché dans Fanal' });
    expect(name).toHaveValue('Maison Lumen');
    expect(name).toHaveAccessibleDescription(
      'Visible seulement par l’équipe. Le nom de la page sur Facebook ne change pas.',
    );
    expect(
      within(settings)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['09 h 30', '12 h 00', '18 h 00']);
    const signature = within(settings).getByRole('textbox', {
      name: 'Signature ajoutée à la fin des publications',
    });
    expect(signature).toHaveValue('Maison Lumen, atelier de luminaires · #maisonlumen');
    expect(signature).toHaveAccessibleDescription('Laissez vide pour ne rien ajouter.');
    expect(
      within(settings).getByRole('checkbox', {
        name: 'Faire valider les publications des rédacteurs sur ce compte',
      }),
    ).toBeChecked();
    expect(savedStatus()).toHaveTextContent('');
    expect(within(settings).getByRole('button', { name: 'Enregistrer' })).toBeEnabled();
    expect(within(settings).getByRole('group', { name: 'Déconnecter ce compte' })).toBeVisible();
    expect(
      within(settings).getByRole('button', { name: 'Déconnecter' }),
    ).toHaveAccessibleDescription('Fanal ne pourra plus publier sur cette page.');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('disconnects the account once confirmed, out of the list, then leaves', async () => {
    const onDisconnected = vi.fn();
    const { queryClient } = renderDialog({ onDisconnected });
    const settings = dialog();

    await userEvent.click(within(settings).getByRole('button', { name: 'Déconnecter' }));
    expect(
      within(settings).getByText(
        'Les 6 publications programmées sur ce compte repasseront en brouillon. Les ' +
          'statistiques passées sont conservées.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(settings).getByRole('button', { name: 'Oui, déconnecter' }));

    await waitFor(() => {
      expect(onDisconnected).toHaveBeenCalledOnce();
    });
    expect(cachedName(queryClient)).toBeUndefined();
    expect(mockAccountsState.accounts.find(({ id }) => id === FACEBOOK.id)?.status).toBe(
      'disconnected',
    );
  });

  it('disables « Enregistrer » while the account disconnects, and tells a failure', async () => {
    let answer: (() => void) | undefined;
    server.use(
      http.delete(
        apiUrl('/accounts/{account_id}'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(HttpResponse.json({}, { status: 503 }));
            };
          }),
      ),
    );
    const onDisconnected = vi.fn();
    const { queryClient } = renderDialog({ onDisconnected });
    const settings = dialog();
    await userEvent.click(within(settings).getByRole('button', { name: 'Déconnecter' }));

    await userEvent.click(within(settings).getByRole('button', { name: 'Oui, déconnecter' }));

    await waitFor(() => {
      expect(within(settings).getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    });
    expect(within(settings).getByRole('button', { name: 'Garder le compte' })).toBeDisabled();
    answer?.();
    expect(await within(settings).findByRole('alert')).toHaveTextContent(
      'Le compte n’a pas pu être déconnecté. Réessayez.',
    );
    expect(within(settings).getByRole('button', { name: 'Enregistrer' })).toBeEnabled();
    expect(cachedName(queryClient)).toBe('Maison Lumen');
    expect(onDisconnected).not.toHaveBeenCalled();
  });

  it('lets nothing disconnect while the settings save', async () => {
    // The API never answers: the settings stay on their way.
    server.use(
      http.patch(apiUrl('/accounts/{account_id}'), () => new Promise<Response>(() => undefined)),
    );
    renderDialog();
    const settings = dialog();

    await userEvent.click(within(settings).getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() => {
      expect(within(settings).getByRole('button', { name: 'Déconnecter' })).toBeDisabled();
    });
  });

  it('saves every setting, then tells it until a value changes again', async () => {
    const { queryClient } = renderDialog();
    const settings = dialog();
    const name = within(settings).getByRole('textbox', { name: 'Nom affiché dans Fanal' });

    await userEvent.clear(name);
    await userEvent.type(name, '  Lumen Boutique ');
    await userEvent.click(
      within(settings).getByRole('button', { name: 'Retirer le créneau 12:00' }),
    );
    await userEvent.clear(
      within(settings).getByRole('textbox', {
        name: 'Signature ajoutée à la fin des publications',
      }),
    );
    await userEvent.click(within(settings).getByRole('checkbox'));
    await userEvent.click(within(settings).getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() => {
      expect(savedStatus()).toHaveTextContent('Modifications enregistrées');
    });
    expect(name).toHaveValue('Lumen Boutique');
    expect(mockAccountsState.accounts[0]).toMatchObject({
      display_name: 'Lumen Boutique',
      settings: { slots: ['09:30', '18:00'], signature: '', requires_review: false },
    });
    expect(cachedName(queryClient)).toBe('Lumen Boutique');

    await userEvent.type(name, 's');

    expect(savedStatus()).toHaveTextContent('');
  });

  it('disables « Enregistrer » while the API answers', async () => {
    let answer: (() => void) | undefined;
    server.use(
      http.patch(
        apiUrl('/accounts/{account_id}'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => {
              resolve(HttpResponse.json(FACEBOOK));
            };
          }),
      ),
    );
    renderDialog();
    const save = within(dialog()).getByRole('button', { name: 'Enregistrer' });

    await userEvent.click(save);

    await waitFor(() => {
      expect(save).toBeDisabled();
    });
    answer?.();
    await waitFor(() => {
      expect(save).toBeEnabled();
    });
    expect(savedStatus()).toHaveTextContent('Modifications enregistrées');
  });

  it('tells a blank name on its field, and sends nothing', async () => {
    const patch = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PATCH') {
        patch();
      }
    });
    renderDialog();
    const name = within(dialog()).getByRole('textbox', { name: 'Nom affiché dans Fanal' });

    await userEvent.clear(name);
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Enregistrer' }));

    expect(await within(dialog()).findByText('Renseignez le nom affiché du compte.')).toBeVisible();
    expect(name).toHaveFocus();
    expect(patch).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it('tells under the form an account disconnected meanwhile', async () => {
    server.use(
      http.patch(apiUrl('/accounts/{account_id}'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/account-not-found', status: 404 },
          { status: 404 },
        ),
      ),
    );
    renderDialog();

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Enregistrer' }));

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'Ce compte n’est plus connecté à l’espace de travail.',
    );
    expect(savedStatus()).toHaveTextContent('');
  });

  it('puts a signature refused by the API on its field', async () => {
    server.use(
      http.patch(apiUrl('/accounts/{account_id}'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'signature', code: 'string_too_long' }],
          },
          { status: 422 },
        ),
      ),
    );
    renderDialog();

    await userEvent.click(within(dialog()).getByRole('button', { name: 'Enregistrer' }));

    const signature = within(dialog()).getByRole('textbox', {
      name: 'Signature ajoutée à la fin des publications',
    });
    await waitFor(() => {
      expect(signature).toHaveAccessibleDescription(
        'Raccourcissez la signature\u00a0: 200 caractères au plus.',
      );
    });
  });

  it('closes from the close button and from « Fermer », as the mockup', async () => {
    const { onClose } = renderDialog();

    const closers = within(dialog()).getAllByRole('button', { name: 'Fermer' });
    expect(closers).toHaveLength(2);
    for (const closer of closers) {
      await userEvent.click(closer);
    }

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('saves nothing without an account', () => {
    renderDialog({ account: undefined });

    expect(dialog()).not.toHaveAccessibleDescription(/./u);
    expect(within(dialog()).getByRole('textbox', { name: 'Nom affiché dans Fanal' })).toHaveValue(
      '',
    );
    expect(within(dialog()).getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    expect(within(dialog()).getByRole('button', { name: 'Déconnecter' })).toBeDisabled();
  });

  it('leaves out the badge of a network that the app does not know', () => {
    const unknown = { ...FACEBOOK, network: 'mastodon' } as unknown as AccountResponse;
    renderDialog({ account: unknown });

    expect(within(dialog()).queryByText('f')).toBeNull();
    expect(dialog()).toHaveAccessibleDescription('Maison Lumen · @maisonlumen');
  });

  it('renders nothing open when closed', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
