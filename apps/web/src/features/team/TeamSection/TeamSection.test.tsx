import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { avatarRecipe } from '../../../components/Avatar/Avatar.css';
import { ToastProvider } from '../../../components/ToastProvider/ToastProvider';
import { DEMO_ACCOUNT } from '../../../mocks/auth/constants';
import { mockTeamState } from '../../../mocks/team/state';
import { findAxeViolations } from '../../../test/axe';
import { createQueryWrapper } from '../../../test/query';
import {
  buildSessionResponse,
  openDemoAdminTestSession,
  openDemoTestSession,
  openTestSession,
  signInWithMocks,
} from '../../../test/session';
import { TeamSection } from './TeamSection';

/**
 * Renders the section, which waits for the team.
 *
 * @returns The render result.
 */
async function renderSection() {
  const view = render(
    <ToastProvider>
      <Suspense fallback={null}>
        <TeamSection />
      </Suspense>
    </ToastProvider>,
    { wrapper: createQueryWrapper() },
  );
  await screen.findByRole('heading', { name: 'Équipe' });
  return view;
}

/**
 * Turns the session of the demo account into one of another role, as an editor's.
 *
 * @param role Role of the session.
 */
function signInAs(role: 'editor' | 'viewer'): void {
  sessionStore.getState().openSession({
    response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role } }),
  });
}

/** Hint of the only admin, on their own row. */
const SOLE_ADMIN_HINT =
  'Seul administrateur de l’espace. Nommez-en un autre avant de changer votre rôle.';

/** Sentence of the DemoRoles mockup above the team. */
const DEMO_SENTENCE =
  'Compte de démonstration partagé : les rôles ne se changent pas, et aucun membre ne peut être ajouté ni retiré.';

/** Sentence of the API that refuses to invite someone to the shared account of the demo. */
const DEMO_INVITATION_REFUSAL =
  'Compte de démonstration partagé : personne ne peut être invité. Rien n’est envoyé.';

/**
 * Makes Hugo Martin an admin in the mocks, as a second admin of the workspace.
 */
function makeHugoAdmin(): void {
  const hugo = mockTeamState.members[1];
  if (hugo) {
    hugo.role = 'admin';
    hugo.requires_review = false;
  }
}

describe('TeamSection', () => {
  it('lists the team of the Accounts mockup for an admin', async () => {
    openTestSession();
    const { container } = await renderSection();

    expect(screen.getByText('Qui peut écrire, programmer et valider')).toBeInTheDocument();
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      `CRCamille Roux (vous)camille@maisonlumen.frAdministrateur${SOLE_ADMIN_HINT}Publie sans validation`,
      'HMHugo Martinhugo@maisonlumen.frRôle de Hugo MartinAdministrateurRédacteurLecteurValidation requise avant publication',
    ]);
    expect(screen.getByRole('combobox', { name: 'Rôle de Hugo Martin' })).toHaveValue('editor');
    expect(screen.queryByText('Vous êtes seul dans l’équipe')).toBeNull();
    expect(
      within(screen.getByText('Hugo Martin').closest('li') ?? document.body).getByRole('checkbox'),
    ).toBeChecked();
    expect(screen.getByText('CR')).toHaveClass(avatarRecipe.classNames.variants.tone.signal);
    expect(screen.getByText('HM')).toHaveClass(avatarRecipe.classNames.variants.tone.tint);
    expect(screen.getByRole('button', { name: 'Inviter un membre' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([
    { role: 'Rédacteur', signIn: openDemoTestSession },
    { role: 'Administrateur', signIn: openDemoAdminTestSession },
  ])('shows the team of the demo without a way to change it, as $role', async (visitor) => {
    await visitor.signIn();
    const { container } = await renderSection();

    const sentence = screen.getByText(DEMO_SENTENCE);
    const list = screen.getByRole('list');
    expect(sentence.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const self = screen.getByText('(vous)').closest('li') ?? document.body;
    expect(self).toHaveTextContent('Visiteur Démo (vous)');
    expect(within(self).getByText(visitor.role)).toBeInTheDocument();
    const hugo = screen.getByText('Hugo Martin').closest('li') ?? document.body;
    expect(within(hugo).getByText('Rédacteur')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('says nothing of the demo outside of it', async () => {
    openTestSession();
    await renderSection();

    expect(screen.queryByText(DEMO_SENTENCE)).toBeNull();
  });

  it('lifts the review of Hugo Martin', async () => {
    openTestSession();
    await renderSection();

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Validation requise avant publication' }),
    );

    expect(screen.getByRole('checkbox')).not.toBeChecked();
    await waitFor(() => {
      expect(mockTeamState.members[1]?.requires_review).toBe(false);
    });
  });

  it('changes the role of Hugo Martin at once, with a toast', async () => {
    openTestSession();
    await renderSection();

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Rôle de Hugo Martin' }),
      'Lecteur',
    );

    expect(
      await screen.findByText('Hugo Martin est maintenant lecteur. Un e-mail l’en informe.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Rôle de Hugo Martin' })).toHaveValue('viewer');
    expect(screen.getByText('Lit les publications, sans en créer')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(mockTeamState.members[1]?.role).toBe('viewer');
  });

  it('asks before the admin leaves their role, then follows their new one', async () => {
    await signInWithMocks();
    makeHugoAdmin();
    await renderSection();

    const menu = screen.getByRole('combobox', { name: 'Rôle de Camille Roux (vous)' });
    await userEvent.selectOptions(menu, 'Rédacteur');
    expect(
      screen.getByRole('alertdialog', { name: 'Ne plus être administrateur\u00a0?' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(menu).toHaveValue('admin');
    expect(mockTeamState.members[0]?.role).toBe('admin');

    await userEvent.selectOptions(menu, 'Lecteur');
    await userEvent.click(screen.getByRole('button', { name: 'Devenir lecteur' }));

    await waitFor(() => {
      expect(sessionStore.getState().session?.workspace.role).toBe('viewer');
    });
    expect(await screen.findByText('Lit les publications, sans en créer')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Inviter un membre' })).toBeNull();
    expect(screen.queryByText(/est maintenant/u)).toBeNull();
  });

  it('tells under the row of the admin why the API kept them', async () => {
    openTestSession();
    makeHugoAdmin();
    await renderSection();
    // Another admin takes the role of Hugo Martin meanwhile: Camille Roux is the last admin.
    const hugo = mockTeamState.members[1];
    if (hugo) {
      hugo.role = 'editor';
    }

    const menu = screen.getByRole('combobox', { name: 'Rôle de Camille Roux (vous)' });
    await userEvent.selectOptions(menu, 'Rédacteur');
    await userEvent.click(screen.getByRole('button', { name: 'Devenir rédacteur' }));

    const row = screen.getByText('Camille Roux').closest('li') ?? document.body;
    expect(await within(row).findByRole('alert')).toHaveTextContent(
      'L’espace doit garder au moins un administrateur. Nommez-en un autre avant de changer ce rôle.',
    );
    expect(menu).toHaveValue('admin');
    expect(sessionStore.getState().session?.workspace.role).toBe('admin');
  });

  it('invites the team of an admin alone in it', async () => {
    openTestSession();
    mockTeamState.members.splice(1);
    const { container } = await renderSection();

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText(SOLE_ADMIN_HINT)).toBeInTheDocument();
    expect(screen.getByText('Vous êtes seul dans l’équipe')).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Inviter un membre' });
    expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[1] ?? document.body);

    expect(screen.getByRole('dialog', { name: 'Inviter un membre' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('opens the invitation, then a fresh one once closed', async () => {
    openTestSession();
    await renderSection();

    await userEvent.click(screen.getByRole('button', { name: 'Inviter un membre' }));
    const dialog = screen.getByRole('dialog', { name: 'Inviter un membre' });
    expect(dialog).toHaveAccessibleDescription('Espace de travail Maison Lumen');
    expect(within(dialog).getByRole('textbox', { name: 'Adresse e-mail' })).toHaveFocus();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Adresse e-mail' }), 'lea');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Inviter un membre' }));
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveValue('');
  });

  it.each(['editor', 'viewer'] as const)('lets a %s read the team only', async (role) => {
    openTestSession();
    signInAs(role);
    await renderSection();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText(SOLE_ADMIN_HINT)).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Camille Roux (vous)');
    expect(screen.getByText('Validation requise avant publication')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inviter un membre' })).not.toBeInTheDocument();
  });

  it('closes the invitation that the demo refuses, and tells why on the page', async () => {
    await openDemoAdminTestSession({ isDemoKnown: false });
    const invitations = structuredClone(mockTeamState.invitations);
    await renderSection();
    await userEvent.click(screen.getByRole('button', { name: 'Inviter un membre' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Adresse e-mail' }),
      'lea@maisonlumen.fr',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Envoyer l’invitation' }));

    expect(await screen.findByText(DEMO_INVITATION_REFUSAL)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(mockTeamState.invitations).toEqual(invitations);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await waitFor(() => {
      expect(screen.queryByText(DEMO_INVITATION_REFUSAL)).toBeNull();
    });
  });
});
