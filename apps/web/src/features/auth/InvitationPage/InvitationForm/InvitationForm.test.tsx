import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { InvitationPreviewResponse } from '../../../../api/types';
import { ToastContext } from '../../../../components/ToastProvider/context';
import type { ToastApi, ToastRequest } from '../../../../components/ToastProvider/types';
import { DEMO_INVITATION } from '../../../../mocks/team/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { InvitationForm, type InvitationFormProps } from './InvitationForm';

/** Invitation of the demo, as the API tells it. */
const DEMO_PREVIEW: InvitationPreviewResponse = {
  email: DEMO_INVITATION.email,
  workspace_name: 'Maison Lumen',
  invited_by: 'Camille Roux',
  role: 'editor',
  requires_review: true,
  expires_at: '2026-12-12T08:00:00Z',
  has_account: false,
};

/** Time of the tests: Saturday 5 December 2026, 10:00 in Paris, a week before the end. */
const NOW = new Date('2026-12-05T09:00:00Z');

/**
 * Renders the form on the page of the demo link.
 *
 * @param props Props of the form; the token and the invitation of the demo by default.
 * @returns The render result, with the router.
 */
function renderForm(props: InvitationFormProps = {}) {
  return renderWithRouter({
    ui: <InvitationForm token={DEMO_INVITATION.token} invitation={DEMO_PREVIEW} {...props} />,
    path: `/invitation?jeton=${DEMO_INVITATION.token}`,
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('InvitationForm', () => {
  it('asks a new address for a name, a new password and the terms', async () => {
    const { container } = await renderForm();

    expect(screen.getByRole('heading', { level: 1, name: 'Rejoindre Maison Lumen' })).toBeVisible();
    expect(screen.getByText('Camille Roux vous invite avec le rôle rédacteur.')).toBeVisible();
    expect(screen.getByText('Invitation de Camille Roux')).toBeVisible();
    expect(
      screen.getByText(
        'Vous écrivez et programmez des publications. Un administrateur les relit avant leur envoi.',
      ),
    ).toBeVisible();
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(email).toHaveValue('lea@maisonlumen.fr');
    expect(email).toHaveAttribute('readonly');
    expect(email).toHaveAccessibleDescription('L’invitation est liée à cette adresse.');
    expect(screen.queryByRole('status')).toBeNull();
    expect(
      screen.getByText(
        /^Ce lien reste valable jusqu’au samedi 12 décembre\. Ce n’est pas vous \? Ignorez simplement cette invitation\.$/u,
      ),
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toBeVisible();
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByRole('list')).toHaveTextContent('8 caractères minimum');
    expect(screen.getByRole('checkbox', { name: /^J’accepte les conditions/ })).not.toBeChecked();
    const button = screen.getByRole('button', { name: 'Créer mon compte' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Renseignez votre nom.');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('asks the address of an account for its password alone', async () => {
    const { container } = await renderForm({
      invitation: { ...DEMO_PREVIEW, has_account: true, invited_by: null, role: 'viewer' },
    });

    expect(screen.getByText('Votre rôle dans l’équipe : lecteur.')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vous avez déjà un compte Fanal avec cette adresse. Saisissez son mot de passe pour rejoindre l’espace.',
    );
    expect(screen.queryByRole('textbox', { name: 'Prénom et nom' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
    expect(screen.getByRole('link', { name: 'Mot de passe oublié\u00a0?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
    expect(
      screen.getByRole('button', { name: 'Se connecter et rejoindre' }),
    ).toHaveAccessibleDescription('Saisissez votre mot de passe.');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('creates the account of Léa, then welcomes her on the dashboard', async () => {
    const user = userEvent.setup();
    const toasts: ToastRequest[] = [];
    const toastApi: ToastApi = {
      showToast: (toast) => {
        toasts.push(toast);
        return String(toasts.length);
      },
      dismissToast: () => undefined,
    };
    const { router } = await renderWithRouter({
      ui: (
        <ToastContext.Provider value={toastApi}>
          <InvitationForm token={DEMO_INVITATION.token} invitation={DEMO_PREVIEW} />
        </ToastContext.Provider>
      ),
      path: `/invitation?jeton=${DEMO_INVITATION.token}`,
    });

    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).toHaveAccessibleDescription(
      'Acceptez les conditions pour continuer.',
    );
    await user.click(screen.getByRole('checkbox'));
    const button = screen.getByRole('button', { name: 'Créer mon compte' });
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute('aria-describedby');
    await user.click(button);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    await waitFor(() => {
      expect(toasts).toEqual([
        {
          title: 'Bienvenue dans Maison Lumen',
          message: 'Vous avez rejoint l’espace avec le rôle rédacteur.',
        },
      ]);
    });
  });

  it('waits with « Création du compte… » while the account is created', async () => {
    const user = userEvent.setup();
    let answer: ((response: Response) => void) | undefined;
    server.use(
      http.post(
        apiUrl('/invitations/{token}/accept'),
        () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      ),
    );
    await renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    await user.click(screen.getByRole('checkbox'));

    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    const button = await screen.findByRole('button', { name: 'Création du compte…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('Léa Moreau');
    answer?.(HttpResponse.error());
    expect(await screen.findByRole('button', { name: 'Créer mon compte' })).toBeEnabled();
  });

  it.each([
    [
      'already-member',
      'Vous faites déjà partie de cet espace de travail. Connectez-vous pour y accéder.Aller à la connexion',
    ],
    [
      'member-elsewhere',
      'Votre compte travaille déjà dans un autre espace de travail.Fanal ne permet qu’un espace par compte. Demandez à Camille Roux d’inviter une autre adresse.',
    ],
  ])('tells the refusal %s under the button', async (code, text) => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl('/invitations/{token}/accept'), () =>
        HttpResponse.json(
          { type: `https://fanal.issoufi.fr/problems/${code}`, status: 409 },
          { status: 409 },
        ),
      ),
    );
    const { container } = await renderForm({ invitation: { ...DEMO_PREVIEW, has_account: true } });

    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells the end of the link alone without a valid date', async () => {
    await renderForm({ invitation: { ...DEMO_PREVIEW, expires_at: 'bientôt' } });

    expect(
      screen.getByText(/^Ce n’est pas vous \? Ignorez simplement cette invitation\.$/u),
    ).toBeVisible();
  });

  it('keeps the rules found while typing out of the fields, in the line under the button', async () => {
    let reads = 0;
    server.events.on('request:start', () => {
      reads += 1;
    });
    await renderForm();
    const name = screen.getByRole('textbox', { name: 'Prénom et nom' });

    fireEvent.submit(name.closest('form') ?? document.body);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Créer mon compte' })).toBeDisabled();
    });
    expect(name).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Mot de passe')).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByText('Renseignez votre nom.')).toHaveLength(1);
    expect(reads).toBe(0);
    server.events.removeAllListeners();
  });

  it('shows the name that the API refused under its field', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl('/invitations/{token}/accept'), () =>
        HttpResponse.json(
          {
            type: 'https://fanal.issoufi.fr/problems/invalid-request',
            status: 422,
            errors: [{ field: 'name', code: 'string_too_long' }],
          },
          { status: 422 },
        ),
      ),
    );
    await renderForm();
    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    await user.click(screen.getByRole('checkbox'));

    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(
      await screen.findByText('Raccourcissez votre nom : 120 caractères au plus.'),
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('tells a server that does not answer under the button', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/invitations/{token}/accept'), () => HttpResponse.error()));
    await renderForm({
      invitation: { ...DEMO_PREVIEW, has_account: true },
    });

    await user.type(screen.getByLabelText('Mot de passe'), 'Lanterne2026{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('calls onInvalidLink when the link died meanwhile', async () => {
    const user = userEvent.setup();
    const onInvalidLink = vi.fn();
    await renderForm({ token: 'mock-invitation-unknown', onInvalidLink });
    await user.type(screen.getByRole('textbox', { name: 'Prénom et nom' }), 'Léa Moreau');
    await user.type(screen.getByLabelText('Mot de passe'), 'Verrerie2026');
    await user.click(screen.getByRole('checkbox'));

    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    await waitFor(() => {
      expect(onInvalidLink).toHaveBeenCalledOnce();
    });
  });

  it('renders nothing without an invitation', async () => {
    const { container } = await renderWithRouter({ ui: <InvitationForm />, path: '/invitation' });

    expect(container).toBeEmptyDOMElement();
  });
});
