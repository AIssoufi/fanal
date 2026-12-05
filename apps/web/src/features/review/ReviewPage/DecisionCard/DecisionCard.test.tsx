import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { REVIEW_COMMENT_MAX_LENGTH } from '../../../../constants/reviews';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { DecisionCard } from './DecisionCard';

/**
 * Gives the comment box of the card.
 *
 * @param name Its label, « Commentaire pour Hugo » by default.
 * @returns The box.
 */
function commentBox(name = 'Commentaire pour Hugo'): HTMLElement {
  return screen.getByRole('textbox', { name });
}

describe('DecisionCard', () => {
  it('renders without props, for the author', async () => {
    await renderWithRouter({ ui: <DecisionCard /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Votre décision' })).toBeInTheDocument();
    expect(commentBox('Commentaire pour l’auteur')).toHaveValue('');
  });

  it('asks for a decision on the post of Hugo, as the mockup', async () => {
    const { container } = await renderWithRouter({ ui: <DecisionCard firstName="Hugo" /> });

    expect(commentBox()).toHaveAttribute(
      'placeholder',
      'Facultatif pour valider, nécessaire pour demander des modifications',
    );
    expect(commentBox()).toHaveAttribute('maxlength', String(REVIEW_COMMENT_MAX_LENGTH));
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Valider et programmer',
      'Demander des modifications',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('approves with the comment typed, or without one', async () => {
    const onApprove = vi.fn();
    await renderWithRouter({ ui: <DecisionCard firstName="Hugo" onApprove={onApprove} /> });

    await userEvent.click(screen.getByRole('button', { name: 'Valider et programmer' }));
    await userEvent.type(commentBox(), 'Parfait.');
    await userEvent.click(screen.getByRole('button', { name: 'Valider et programmer' }));

    expect(onApprove.mock.calls).toEqual([[''], ['Parfait.']]);
  });

  it('asks for a comment before asking for changes, on the comment box', async () => {
    const onRequestChanges = vi.fn();
    await renderWithRouter({
      ui: <DecisionCard firstName="Hugo" onRequestChanges={onRequestChanges} />,
    });

    await userEvent.type(commentBox(), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Demander des modifications' }));

    expect(onRequestChanges).not.toHaveBeenCalled();
    expect(commentBox()).toHaveFocus();
    expect(commentBox()).toHaveAccessibleDescription('Expliquez à Hugo ce qu’il faut changer.');
    expect(commentBox()).toBeInvalid();

    await userEvent.type(commentBox(), 'Ajoutez le prix.');
    expect(screen.queryByText('Expliquez à Hugo ce qu’il faut changer.')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Demander des modifications' }));

    expect(onRequestChanges).toHaveBeenCalledWith('   Ajoutez le prix.');
  });

  it('asks the comment again when the API refused it', async () => {
    await renderWithRouter({ ui: <DecisionCard firstName="Hugo" isCommentRefused /> });

    expect(commentBox()).toHaveAccessibleDescription('Expliquez à Hugo ce qu’il faut changer.');
  });

  it('waits while a decision is on its way', async () => {
    await renderWithRouter({ ui: <DecisionCard isDeciding /> });

    expect(screen.getByRole('button', { name: 'Valider et programmer' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Demander des modifications' })).toBeDisabled();
  });

  it('tells an approval, then leads back to the dashboard, its title focused', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <DecisionCard
          firstName="Hugo"
          verdict="approved"
          plannedOn="le jeudi 10 décembre à 09 h 30"
        />
      ),
    });

    const title = screen.getByRole('heading', { level: 2, name: 'Publication validée' });
    expect(title).toHaveFocus();
    expect(
      screen.getByText('Elle partira le jeudi 10 décembre à 09 h 30. Hugo est prévenu.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour au tableau de bord' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Annuler ma décision' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells a request of changes', async () => {
    await renderWithRouter({ ui: <DecisionCard firstName="Hugo" verdict="changes_requested" /> });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Modifications demandées' }),
    ).toHaveFocus();
    expect(
      screen.getByText(
        'Hugo reçoit votre commentaire. La publication revient dans ses brouillons jusqu’à sa nouvelle soumission.',
      ),
    ).toBeInTheDocument();
  });
});
