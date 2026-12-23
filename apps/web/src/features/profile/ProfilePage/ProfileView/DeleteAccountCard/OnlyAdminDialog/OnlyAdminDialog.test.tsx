import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { renderWithRouter } from '../../../../../../test/router';
import { OnlyAdminDialog } from './OnlyAdminDialog';

/** Title of the dialog. */
const TITLE = 'Nommez d’abord un autre administrateur';

describe('OnlyAdminDialog', () => {
  it.each([
    {
      otherMembers: 2,
      lines: [
        'Vous êtes la seule personne à administrer l’espace Maison Lumen, et 2 autres personnes en font partie.',
        'Dans Comptes et équipe, donnez le rôle « Administrateur » à l’une d’elles, puis revenez supprimer votre compte. Rien n’est supprimé.',
      ],
    },
    {
      otherMembers: 1,
      lines: [
        'Vous êtes la seule personne à administrer l’espace Maison Lumen, et une autre personne en fait partie.',
        'Dans Comptes et équipe, donnez le rôle « Administrateur » à cette personne, puis revenez supprimer votre compte. Rien n’est supprimé.',
      ],
    },
  ])('tells who can take the role, among $otherMembers', async ({ otherMembers, lines }) => {
    const { router, container } = await renderWithRouter({
      ui: (
        <OnlyAdminDialog
          isOpen
          workspaceName="Maison Lumen"
          otherMembers={otherMembers}
          onClose={vi.fn()}
        />
      ),
      path: '/profil',
    });
    const dialog = within(screen.getByRole('dialog', { name: TITLE }));

    expect(dialog.getByRole('heading', { name: TITLE })).toHaveFocus();
    for (const line of lines) {
      expect(dialog.getByText(line)).toBeInTheDocument();
    }
    expect(await findAxeViolations(container)).toEqual([]);
    await userEvent.click(dialog.getByRole('link', { name: 'Ouvrir Comptes et équipe' }));

    expect(router.state.location.pathname).toBe('/comptes');
  });

  it('closes from its button', async () => {
    const onClose = vi.fn();
    await renderWithRouter({
      ui: (
        <OnlyAdminDialog isOpen workspaceName="Maison Lumen" otherMembers={1} onClose={onClose} />
      ),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('shows nothing while closed', async () => {
    await renderWithRouter({
      ui: (
        <OnlyAdminDialog
          isOpen={false}
          workspaceName="Maison Lumen"
          otherMembers={1}
          onClose={vi.fn()}
        />
      ),
    });

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
