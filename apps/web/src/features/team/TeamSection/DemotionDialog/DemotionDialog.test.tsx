import { buttonRecipe } from '@fanal/ui';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { DemotionDialog } from './DemotionDialog';

/** End of the text of the confirmation, after the new role. */
const DEMOTION_END =
  'Vous ne pourrez plus inviter de membres, changer les rôles ni valider les publications. Seul un autre administrateur pourra vous rendre ce rôle.';

describe('DemotionDialog', () => {
  it('stays closed without a role', () => {
    render(<DemotionDialog />);

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('asks before the admin becomes an editor, as in the mockup', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<DemotionDialog role="editor" onConfirm={onConfirm} onCancel={onCancel} />);

    const dialog = screen.getByRole('alertdialog', { name: 'Ne plus être administrateur\u00a0?' });
    expect(dialog).toHaveAccessibleDescription(`Vous deviendrez rédacteur. ${DEMOTION_END}`);
    await userEvent.click(screen.getByRole('button', { name: 'Devenir rédacteur' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(await findAxeViolations(document.body)).toEqual([]);
  });

  it('confirms with the filled Danger button of the kit', () => {
    render(<DemotionDialog role="editor" />);

    expect(screen.getByRole('button', { name: 'Devenir rédacteur' })).toHaveClass(
      buttonRecipe.classNames.variants.variant.danger,
    );
  });

  it('names the role of a viewer, and keeps the role from « Annuler »', async () => {
    const onCancel = vi.fn();
    render(<DemotionDialog role="viewer" onCancel={onCancel} />);

    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
      `Vous deviendrez lecteur. ${DEMOTION_END}`,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Devenir lecteur' })).toBeInTheDocument();
  });
});
