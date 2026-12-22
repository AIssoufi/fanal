import { buttonRecipe } from '@fanal/ui';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { findAxeViolations } from '../../../../test/axe';
import { DeleteDraftDialog } from './DeleteDraftDialog';

/**
 * Builds the draft "Live depuis l’atelier" of the mocks.
 *
 * @returns The draft.
 */
function liveDraft(): PostResponse {
  const seed = MOCK_POST_SEEDS[1];
  if (!seed) {
    throw new Error('The seed of the live is missing.');
  }
  return toMockPost({ seed, now: Date.now() });
}

describe('DeleteDraftDialog', () => {
  it('stays closed without a draft', () => {
    render(<DeleteDraftDialog />);

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('asks to confirm with the texts of the DeleteDraft mockup', async () => {
    render(<DeleteDraftDialog draft={liveDraft()} />);

    const dialog = screen.getByRole('alertdialog', {
      name: 'Supprimer le brouillon «\u00a0Live depuis l’atelier\u00a0»\u00a0?',
    });
    expect(dialog).toHaveAccessibleDescription(
      'Le texte et les médias de ce brouillon seront supprimés pour toute l’équipe. ' +
        'Cette action ne peut pas être annulée.',
    );
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Garder le brouillon',
      'Supprimer',
    ]);
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('confirms with the Danger button of the kit, and keeps with a plain one', () => {
    render(<DeleteDraftDialog draft={liveDraft()} />);

    const { danger, secondary } = buttonRecipe.classNames.variants.variant;
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveClass(danger);
    expect(screen.getByRole('button', { name: 'Garder le brouillon' })).toHaveClass(secondary);
  });

  it('names a draft without title', () => {
    render(<DeleteDraftDialog draft={{ ...liveDraft(), title: '' }} />);

    expect(
      screen.getByRole('alertdialog', { name: 'Supprimer ce brouillon\u00a0?' }),
    ).toBeInTheDocument();
  });

  it('keeps the draft or deletes it', async () => {
    const user = userEvent.setup();
    const onKeep = vi.fn();
    const onConfirm = vi.fn();
    render(<DeleteDraftDialog draft={liveDraft()} onKeep={onKeep} onConfirm={onConfirm} />);

    await user.click(screen.getByRole('button', { name: 'Garder le brouillon' }));
    expect(onKeep).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('waits for the deletion on its way', () => {
    render(<DeleteDraftDialog draft={liveDraft()} isDeleting />);

    expect(screen.getByRole('button', { name: 'Garder le brouillon' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeDisabled();
  });

  it('keeps working without callbacks', async () => {
    const user = userEvent.setup();
    render(<DeleteDraftDialog draft={liveDraft()} />);

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    await user.click(screen.getByRole('button', { name: 'Garder le brouillon' }));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});
