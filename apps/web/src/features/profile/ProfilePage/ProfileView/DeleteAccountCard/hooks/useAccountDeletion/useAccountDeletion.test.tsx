import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../../../../api/session/store';
import type { DeletionPreviewResponse } from '../../../../../../../api/types';
import { ToastProvider } from '../../../../../../../components/ToastProvider/ToastProvider';
import { server } from '../../../../../../../mocks/server';
import { apiUrl } from '../../../../../../../mocks/utils';
import type { AccountDeletionOutcome } from '../../../../../../../router/types';
import { renderWithRouter } from '../../../../../../../test/router';
import {
  openGoogleSignUpTestSession,
  openSignUpTestSession,
  TEST_SIGN_UP,
} from '../../../../../../../test/session';
import { deletionResultStore } from '../../../../../../auth/store/deletionResultStore';
import { DeleteAccountCard } from '../../DeleteAccountCard';

/** Title of the confirmation, with its no-break space. */
const TITLE = /^Supprimer votre compte\s\?$/;

/** Start of the `type` of the problems of Fanal. */
const PROBLEMS = 'https://fanal.issoufi.fr/problems/';

/** What the deletion leaves in a team that has two other members. */
const TEAM_PREVIEW: DeletionPreviewResponse = {
  workspace_name: 'Atelier Morel',
  other_members: 2,
  is_only_admin: false,
};

/** Parameters of {@link renderDeletion}. */
interface RenderDeletionParams {
  /** Whether the account has a password: Inès Morel, or else Jade Morel. */
  hasPassword?: boolean;
  /** Outcome of the proof in the address of the page. */
  outcome?: AccountDeletionOutcome;
}

/**
 * Renders the hook through its card, whose dialogs hold the fields and the buttons it focuses.
 *
 * @param params The account and the outcome of its proof.
 * @returns The render result with the router, and the spy of the outcome read.
 */
async function renderDeletion({ hasPassword = true, outcome }: RenderDeletionParams = {}) {
  const { user } = hasPassword
    ? await openSignUpTestSession()
    : await openGoogleSignUpTestSession();
  const onOutcomeRead = vi.fn();
  const view = await renderWithRouter({
    ui: (
      <ToastProvider>
        <DeleteAccountCard
          name={user.name}
          email={user.email}
          hasPassword={hasPassword}
          outcome={outcome}
          onOutcomeRead={onOutcomeRead}
        />
      </ToastProvider>
    ),
    path: '/profil',
  });
  return { ...view, onOutcomeRead };
}

/** Opens the confirmation from the card. */
async function openConfirmation() {
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
  await screen.findByRole('dialog', { name: TITLE });
}

/** Presses « Supprimer définitivement ». */
async function pressDelete() {
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));
}

/** Types the password of Inès Morel, then sends the deletion. */
async function deleteWithPassword() {
  await userEvent.type(screen.getByLabelText('Mot de passe'), TEST_SIGN_UP.password);
  await pressDelete();
}

/** Parameters of {@link refuse}. */
interface RefuseParams {
  /** Status of the answer. */
  status: number;
  /** Code of the problem, the end of its `type`. */
  code: string;
  /** Headers of the answer. */
  headers?: Record<string, string>;
}

/**
 * Builds a refusal of the API.
 *
 * @param params The status, the code and the headers.
 * @returns The answer.
 */
function refuse({ status, code, headers }: RefuseParams) {
  return HttpResponse.json({ type: `${PROBLEMS}${code}`, status }, { status, headers });
}

/**
 * Records the bodies sent to `POST /me/deletion`, with the answers of the test in their order,
 * then the mocks.
 *
 * @param answers Answers of the first calls.
 * @returns The bodies, in their order.
 */
function recordDeletions(answers: (() => Response | Promise<Response>)[] = []) {
  const bodies: unknown[] = [];
  server.use(
    http.post(apiUrl('/me/deletion'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return answers[bodies.length - 1]?.();
    }),
  );
  return bodies;
}

describe('useAccountDeletion', () => {
  it.each([
    {
      name: 'the server fails',
      answer: () => refuse({ status: 500, code: 'internal-error' }),
      message: 'La suppression a échoué. Rien n’est supprimé. Réessayez dans quelques instants.',
    },
    {
      name: 'the tries are too many',
      answer: () =>
        refuse({ status: 429, code: 'too-many-attempts', headers: { 'Retry-After': '700' } }),
      message: 'Trop de tentatives. Rien n’est supprimé. Réessayez dans 12 minutes.',
    },
    {
      name: 'nothing answers',
      answer: () => HttpResponse.error(),
      message: 'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    },
  ])('keeps the account and the password typed when $name', async ({ answer, message }) => {
    const bodies = recordDeletions([answer]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(bodies).toEqual([{ password: TEST_SIGN_UP.password }]);
    expect(screen.getByLabelText('Mot de passe')).toHaveValue(TEST_SIGN_UP.password);
    expect(screen.getByRole('button', { name: 'Supprimer définitivement' })).toBeEnabled();
    expect(router.state.location.pathname).toBe('/profil');
    expect(deletionResultStore.getState().result).toBeNull();
  });

  it.each([
    { name: 'nothing', typed: '', message: /^Saisissez votre mot de passe\.$/ },
    {
      name: 'too much',
      typed: 'a'.repeat(257),
      message: /^Raccourcissez le mot de passe\s: 256 caractères au plus\.$/,
    },
  ])('sends no request with $name in the field', async ({ typed, message }) => {
    const bodies = recordDeletions();
    await renderDeletion();
    await openConfirmation();
    const field = screen.getByLabelText('Mot de passe');
    fireEvent.change(field, { target: { value: typed } });
    await pressDelete();

    await waitFor(() => {
      expect(field).toHaveAccessibleDescription(message);
    });
    expect(field).toHaveFocus();
    expect(bodies).toEqual([]);
  });

  it.each([
    {
      outcome: 'refus',
      role: 'status',
      message: 'Connexion avec Google annulée. Rien n’est supprimé.',
    },
    {
      outcome: 'expire',
      role: 'alert',
      message: 'La connexion avec Google a pris trop de temps. Rien n’est supprimé. Réessayez.',
    },
    {
      outcome: 'indisponible',
      role: 'alert',
      message: 'La connexion avec Google n’est pas disponible pour le moment. Rien n’est supprimé.',
    },
    {
      outcome: 'erreur',
      role: 'alert',
      message: 'La connexion avec Google a échoué. Rien n’est supprimé. Réessayez.',
    },
    {
      outcome: 'autre-compte',
      role: 'alert',
      message:
        'Ce n’est pas le compte Google de votre compte Fanal. Rien n’est supprimé. Choisissez jade.morel@gmail.com.',
    },
  ] as const)(
    'opens again on the button of Google after "$outcome"',
    async ({ outcome, role, message }) => {
      const bodies = recordDeletions();
      const { onOutcomeRead } = await renderDeletion({ hasPassword: false, outcome });
      const dialog = within(await screen.findByRole('dialog', { name: TITLE }));

      expect(dialog.getByRole(role)).toHaveTextContent(message);
      await waitFor(() => {
        expect(dialog.getByRole('button', { name: 'Continuer avec Google' })).toHaveFocus();
      });
      expect(dialog.queryByText('Identité confirmée')).toBeNull();
      expect(onOutcomeRead).toHaveBeenCalledOnce();
      expect(bodies).toEqual([]);
    },
  );

  it('asks for Google first, without a request, when the account has no password', async () => {
    const bodies = recordDeletions();
    await renderDeletion({ hasPassword: false });
    await openConfirmation();
    await pressDelete();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirmez d’abord avec Google. Rien n’est supprimé.',
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toHaveFocus();
    });
    expect(bodies).toEqual([]);
  });

  it.each(['google-proof-missing', 'google-proof-expired'])(
    'asks for Google again when the proof is over, for "%s"',
    async (code) => {
      const bodies = recordDeletions([() => refuse({ status: 409, code })]);
      await renderDeletion({ outcome: 'confirme' });
      const dialog = within(await screen.findByRole('dialog', { name: TITLE }));
      expect(dialog.getByText('Identité confirmée')).toBeInTheDocument();
      await pressDelete();

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'La confirmation avec Google a expiré. Rien n’est supprimé. Confirmez à nouveau.',
      );
      expect(bodies).toEqual([{ password: null }]);
      expect(screen.queryByText('Identité confirmée')).toBeNull();
      expect(screen.getByLabelText('Mot de passe')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toHaveFocus();
      });
    },
  );

  it('tells that Google cannot start, then forgets it at the next start', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let starts = 0;
    server.use(
      http.post(apiUrl('/me/deletion/google'), async () => {
        starts += 1;
        if (starts > 1) {
          await gate;
        }
        return refuse({ status: 503, code: 'google-sign-in-unavailable' });
      }),
    );
    await renderDeletion();
    await openConfirmation();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La connexion avec Google n’est pas disponible pour le moment. Rien n’est supprimé.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Supprimer définitivement' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Garder mon compte' }));
    release();

    await openConfirmation();
    expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sends the deletion once, and stays open until the answer', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const bodies = recordDeletions([
      async () => {
        await gate;
        return new HttpResponse(null, { status: 204 });
      },
    ]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();
    const dialog = screen.getByRole('dialog', { name: TITLE });
    const form = within(dialog).getByRole('form');
    fireEvent.submit(form);
    fireEvent(dialog, new Event('cancel', { cancelable: true }));

    expect(await within(dialog).findByRole('button', { name: 'Suppression…' })).toBeInTheDocument();
    expect(dialog).toBeVisible();
    release();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(bodies).toHaveLength(1);
  });

  it('confirms the deletion when the next try after a call without an answer succeeds', async () => {
    const bodies = recordDeletions([() => HttpResponse.error()]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();
    await screen.findByRole('alert');
    await pressDelete();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(bodies).toHaveLength(2);
    expect(deletionResultStore.getState().result).toBe('deleted');
  });

  it('asks to check the deletion when the session is gone after a call without an answer', async () => {
    recordDeletions([
      () => HttpResponse.error(),
      () => refuse({ status: 401, code: 'invalid-access-token' }),
      () => refuse({ status: 401, code: 'invalid-access-token' }),
    ]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();
    await screen.findByRole('alert');
    await pressDelete();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(deletionResultStore.getState().result).toBe('unconfirmed');
    await waitFor(() => {
      expect(sessionStore.getState().session).toBeNull();
    });
  });

  it('announces nothing once a refusal told that the account still exists', async () => {
    const bodies = recordDeletions([
      () => HttpResponse.error(),
      () => refuse({ status: 429, code: 'too-many-attempts', headers: { 'Retry-After': '60' } }),
      () => refuse({ status: 401, code: 'invalid-access-token' }),
      () => refuse({ status: 401, code: 'invalid-access-token' }),
    ]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();
    await screen.findByText(/^Le serveur n’a pas répondu/);
    await pressDelete();
    await screen.findByText(/^Trop de tentatives/);
    await pressDelete();

    await waitFor(() => {
      expect(bodies.length).toBeGreaterThan(2);
    });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Supprimer définitivement' })).toBeEnabled();
    });
    expect(deletionResultStore.getState().result).toBeNull();
    expect(router.state.location.pathname).toBe('/profil');
  });

  it('announces no deletion when the session is closed at the first call', async () => {
    const bodies = recordDeletions([
      () => refuse({ status: 401, code: 'invalid-access-token' }),
      () => refuse({ status: 401, code: 'invalid-access-token' }),
    ]);
    const { router } = await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Supprimer définitivement' })).toBeEnabled();
    });
    expect(bodies.length).toBeGreaterThan(0);
    expect(deletionResultStore.getState().result).toBeNull();
    expect(router.state.location.pathname).toBe('/profil');
  });

  it('sends the last admin to the team, as it is now', async () => {
    const previews = [TEAM_PREVIEW, { ...TEAM_PREVIEW, other_members: 3, is_only_admin: true }];
    let reads = 0;
    server.use(
      http.get(apiUrl('/me/deletion'), () => {
        reads += 1;
        return HttpResponse.json(previews[reads - 1]);
      }),
    );
    recordDeletions([() => refuse({ status: 409, code: 'last-admin' })]);
    await renderDeletion();
    await openConfirmation();
    await deleteWithPassword();
    const title = 'Nommez d’abord un autre administrateur';
    const dialog = await screen.findByRole('dialog', { name: title });

    expect(dialog).toHaveTextContent('3 autres personnes en font partie');
    expect(screen.queryByRole('dialog', { name: TITLE })).toBeNull();
    await waitFor(() => {
      expect(within(dialog).getByRole('heading', { name: title })).toHaveFocus();
    });
  });

  it('offers to try again when the lists cannot be read', async () => {
    let isDown = true;
    server.use(http.get(apiUrl('/me/deletion'), () => (isDown ? HttpResponse.error() : undefined)));
    await renderDeletion();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));

    expect(
      await screen.findByText('Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: TITLE })).toBeNull();
    expect(screen.getByRole('button', { name: 'Supprimer mon compte' })).toBeEnabled();
    isDown = false;
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('dialog', { name: TITLE })).toBeInTheDocument();
  });

  it('keeps the proof of Google when the lists are read at the second try', async () => {
    let isDown = true;
    server.use(http.get(apiUrl('/me/deletion'), () => (isDown ? HttpResponse.error() : undefined)));
    await renderDeletion({ outcome: 'confirme' });
    const retry = await screen.findByRole('button', { name: 'Réessayer' });
    isDown = false;
    await userEvent.click(retry);

    expect(await screen.findByText('Identité confirmée')).toBeInTheDocument();
  });

  it('opens nothing once the page is left before the answer', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const isAnswered = vi.fn();
    server.use(
      http.get(apiUrl('/me/deletion'), async () => {
        await gate;
        isAnswered();
        return HttpResponse.error();
      }),
    );
    const { unmount } = await renderDeletion();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    expect(screen.getByRole('button', { name: 'Supprimer mon compte' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    unmount();
    release();

    await waitFor(() => {
      expect(isAnswered).toHaveBeenCalled();
    });
    expect(screen.queryByText(/^Le serveur ne répond pas/)).toBeNull();
  });
});
