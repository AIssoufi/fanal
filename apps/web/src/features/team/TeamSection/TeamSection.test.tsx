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
import { buildSessionResponse, openTestSession } from '../../../test/session';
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

describe('TeamSection', () => {
  it('lists the team of the Accounts mockup for an admin', async () => {
    openTestSession();
    const { container } = await renderSection();

    expect(screen.getByText('Qui peut écrire, programmer et valider')).toBeInTheDocument();
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'CRCamille Rouxcamille@maisonlumen.frAdministrateurPublie sans validation',
      'HMHugo Martinhugo@maisonlumen.frRédacteurValidation requise avant publication',
    ]);
    expect(
      within(screen.getByText('Hugo Martin').closest('li') ?? document.body).getByRole('checkbox'),
    ).toBeChecked();
    expect(screen.getByText('CR')).toHaveClass(avatarRecipe.classNames.variants.tone.signal);
    expect(screen.getByText('HM')).toHaveClass(avatarRecipe.classNames.variants.tone.tint);
    expect(screen.getByRole('button', { name: 'Inviter un membre' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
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
    expect(screen.getByText('Validation requise avant publication')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inviter un membre' })).not.toBeInTheDocument();
  });
});
