import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../../api/session/store';
import { ToastProvider } from '../../../../../components/ToastProvider/ToastProvider';
import { mockAuthState } from '../../../../../mocks/auth/state';
import { server } from '../../../../../mocks/server';
import { findAxeViolations } from '../../../../../test/axe';
import { renderWithRouter } from '../../../../../test/router';
import {
  openGoogleSignUpTestSession,
  openReviewedEditorTestSession,
  openSignUpTestSession,
  signInWithMocks,
  TEST_SIGN_UP,
} from '../../../../../test/session';
import { deletionResultStore } from '../../../../auth/store/deletionResultStore';
import { DeleteAccountCard, type DeleteAccountCardProps } from './DeleteAccountCard';

/** Title of the confirmation, with its no-break space. */
const TITLE = /^Supprimer votre compte\s\?$/;

/** Title of the dialog of the only admin of a team. */
const ONLY_ADMIN_TITLE = 'Nommez d’abord un autre administrateur';

/**
 * Renders the card of the account whose session is open.
 *
 * @param props Props of the card that the test changes.
 * @returns The render result, with the router.
 */
function renderCard(props: Partial<DeleteAccountCardProps> = {}) {
  return renderWithRouter({
    ui: (
      <ToastProvider>
        <DeleteAccountCard name="Inès Morel" email={TEST_SIGN_UP.email} hasPassword {...props} />
      </ToastProvider>
    ),
    path: '/profil',
  });
}

/** Presses the button of the card, on its own while no dialog is open. */
async function pressOpen() {
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
}

/**
 * Waits for the confirmation.
 *
 * @returns The queries of the dialog.
 */
async function findConfirmation() {
  return within(await screen.findByRole('dialog', { name: TITLE }));
}

/**
 * Reads the lists of the confirmation.
 *
 * @returns The lines of each list, in their order.
 */
function readLists() {
  return screen
    .getAllByRole('list')
    .map((list) => within(list).getAllByRole('listitem'))
    .map((items) => items.map((item) => item.textContent.replaceAll(/\s/g, ' ')));
}

describe('DeleteAccountCard', () => {
  it('tells what the deletion does before any dialog', async () => {
    await openSignUpTestSession();
    const { container } = await renderCard();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Supprimer mon compte' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Votre nom et votre adresse e-mail sont supprimés définitivement. Vous verrez d’abord ce qui est supprimé et ce qui reste.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Supprimer mon compte' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('lists what goes with a workspace where nobody else is', async () => {
    await openSignUpTestSession();
    await renderCard();
    await pressOpen();
    await findConfirmation();

    const lists = readLists();
    expect(lists).toHaveLength(1);
    expect(lists[0]).toContain('Votre nom, votre adresse e-mail et votre mot de passe');
    expect(lists[0]).toContain('Ses publications programmées, qui ne partiront pas');
    expect(screen.queryByRole('heading', { name: 'Ce qui reste' })).toBeNull();
  });

  it('lists what stays in a workspace with other members', async () => {
    await openReviewedEditorTestSession();
    await renderCard();
    await pressOpen();
    await findConfirmation();

    const [deleted, kept] = readLists();
    expect(deleted).toContain('Vos sessions ouvertes, sur tous vos appareils');
    expect(kept).toContain('Vos publications programmées, qui partent à la date prévue');
    expect(screen.getByRole('heading', { name: 'Ce qui reste' })).toBeInTheDocument();
  });

  it('deletes the account with its password, then opens the sign-in page', async () => {
    await openSignUpTestSession();
    const { router } = await renderCard();
    await pressOpen();
    const dialog = await findConfirmation();
    await userEvent.type(dialog.getByLabelText('Mot de passe'), TEST_SIGN_UP.password);
    await userEvent.click(dialog.getByRole('button', { name: 'Supprimer définitivement' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    await waitFor(() => {
      expect(sessionStore.getState().session).toBeNull();
    });
    expect(mockAuthState.accounts.some(({ email }) => email === TEST_SIGN_UP.email)).toBe(false);
    expect(deletionResultStore.getState().isAnnounced).toBe(true);
  });

  it('deletes nothing with a wrong password, and gives the emptied field the focus', async () => {
    await openSignUpTestSession();
    await renderCard();
    await pressOpen();
    const dialog = await findConfirmation();
    await userEvent.type(dialog.getByLabelText('Mot de passe'), 'Phare2027{Enter}');

    const field = dialog.getByLabelText('Mot de passe');
    await waitFor(() => {
      expect(field).toHaveAccessibleDescription('Mot de passe incorrect. Rien n’est supprimé.');
    });
    expect(field).toHaveValue('');
    expect(field).toBeInvalid();
    await waitFor(() => {
      expect(field).toHaveFocus();
    });
    expect(mockAuthState.accounts.some(({ email }) => email === TEST_SIGN_UP.email)).toBe(true);
    expect(sessionStore.getState().session).not.toBeNull();
  });

  it('brings a refusal above the buttons into view, each time it shows', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockClear();
    server.use(http.post('*/me/deletion', () => HttpResponse.error()));
    await openSignUpTestSession();
    await renderCard();
    await pressOpen();
    const dialog = await findConfirmation();
    expect(scrollIntoView).not.toHaveBeenCalled();
    await userEvent.type(dialog.getByLabelText('Mot de passe'), `${TEST_SIGN_UP.password}{Enter}`);

    const refusal = await dialog.findByRole('alert');
    expect(refusal).toHaveTextContent(
      'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    );
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toContainElement(refusal);

    await userEvent.click(dialog.getByRole('button', { name: 'Supprimer définitivement' }));
    await waitFor(() => {
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });
  });

  it('deletes an account without a password once Google confirmed it', async () => {
    const { user } = await openGoogleSignUpTestSession();
    mockAuthState.deletionProof = { accountId: user.id, provenAt: Date.now() };
    const { router } = await renderCard({
      name: user.name,
      email: user.email,
      hasPassword: false,
      outcome: 'confirme',
    });
    const dialog = await findConfirmation();

    await waitFor(() => {
      expect(dialog.getByText('Identité confirmée')).toHaveFocus();
    });
    expect(readLists()[0]).toContain('Votre nom et votre adresse e-mail');
    await userEvent.click(dialog.getByRole('button', { name: 'Supprimer définitivement' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(mockAuthState.accounts.some(({ id }) => id === user.id)).toBe(false);
  });

  it('sends the only admin of a team to hand over the role first', async () => {
    await signInWithMocks();
    const { router } = await renderCard({ name: 'Camille Roux', email: 'camille@maisonlumen.fr' });
    await pressOpen();
    const dialog = within(await screen.findByRole('dialog', { name: ONLY_ADMIN_TITLE }));

    expect(screen.queryByRole('dialog', { name: TITLE })).toBeNull();
    expect(dialog.queryByRole('button', { name: 'Supprimer définitivement' })).toBeNull();
    await userEvent.click(dialog.getByRole('link', { name: 'Ouvrir Comptes et équipe' }));
    expect(router.state.location.pathname).toBe('/comptes');
  });

  it('gives the focus back to its button, and forgets the password typed', async () => {
    await openSignUpTestSession();
    await renderCard();
    await pressOpen();
    const dialog = await findConfirmation();
    await userEvent.type(dialog.getByLabelText('Mot de passe'), 'Phare2027');
    await userEvent.click(dialog.getByRole('button', { name: 'Garder mon compte' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Supprimer mon compte' })).toHaveFocus();
    });
    await pressOpen();
    expect((await findConfirmation()).getByLabelText('Mot de passe')).toHaveValue('');
  });
});
