import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { REVIEW_COMMENT_MAX_LENGTH } from '../../../../constants/reviews';
import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import type { CancelRefusal } from '../../types';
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

/** Props of {@link RefusedCard}. */
interface RefusedCardProps {
  /** Refusal that « Annuler ma décision » meets. */
  refusal: CancelRefusal;
}

/**
 * Card of an approval of the post `post-1` whose cancellation comes too late, as the API refuses
 * it once « Annuler ma décision » is clicked.
 */
function RefusedCard({ refusal }: RefusedCardProps) {
  const [isRefused, setIsRefused] = useState(false);
  return (
    <DecisionCard
      firstName="Hugo"
      verdict="approved"
      plannedOn="le jeudi 10 décembre à 09 h 30"
      canCancel
      refusal={isRefused ? refusal : undefined}
      postId="post-1"
      onCancel={() => {
        setIsRefused(true);
      }}
    />
  );
}

describe('DecisionCard', () => {
  it('renders without props, for a member who deleted their account', async () => {
    await renderWithRouter({ ui: <DecisionCard /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Votre décision' })).toBeInTheDocument();
    expect(commentBox('Commentaire')).toHaveValue('');
    expect(commentBox('Commentaire')).toHaveAccessibleDescription(
      'La publication revient dans les brouillons de l’espace. Personne ne reçoit d’e-mail.',
    );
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

  it('tells a decision taken before the screen opened without moving the focus', async () => {
    await renderWithRouter({
      ui: <DecisionCard firstName="Hugo" verdict="approved" isSaved canCancel />,
    });

    expect(
      screen.getByRole('heading', { level: 2, name: 'Publication validée' }),
    ).not.toHaveFocus();
    expect(screen.getByRole('button', { name: 'Annuler ma décision' })).toBeInTheDocument();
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
      screen.getByText('Elle partira le jeudi 10 décembre à 09 h 30. Un e-mail prévient Hugo.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour au tableau de bord' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Annuler ma décision' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('offers the admin who decided to cancel their decision, as the ReviewUndo mockup', async () => {
    const onCancel = vi.fn();
    const { container } = await renderWithRouter({
      ui: <DecisionCard firstName="Hugo" verdict="approved" canCancel onCancel={onCancel} />,
    });

    const cancel = screen.getByRole('button', { name: 'Annuler ma décision' });
    expect(cancel).not.toHaveAttribute('aria-busy', 'true');
    await userEvent.click(cancel);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Retour au tableau de bord',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('waits while the cancellation is on its way, focusable', async () => {
    const onCancel = vi.fn();
    await renderWithRouter({
      ui: <DecisionCard verdict="approved" canCancel isCancelling onCancel={onCancel} />,
    });

    const cancel = screen.getByRole('button', { name: 'Annulation…' });
    expect(cancel).toHaveAttribute('aria-disabled', 'true');
    expect(cancel).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(cancel);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('tells that the planned date passed, and offers to see the post', async () => {
    const text =
      'La date prévue de la publication est passée. Votre décision ne peut plus être annulée.';
    const { container } = await renderWithRouter({
      ui: <RefusedCard refusal={{ text, isPastDate: true }} />,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Annuler ma décision' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Publication validée' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(`Trop tard pour annuler${text}`);
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/publier/post-1',
    ]);
    expect(screen.getByRole('link', { name: 'Voir la publication' })).toHaveFocus();
    expect(screen.queryByText(/Elle partira/u)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([
    [
      'a post taken back',
      { text: 'Hugo Martin a déjà repris la publication.', isPastDate: false },
      'p-1',
    ],
    [
      'a passed date without the id of the post',
      { text: 'La date prévue de la publication est passée.', isPastDate: true },
      undefined,
    ],
  ])('leads back to the dashboard after %s', async (_case, refusal, postId) => {
    await renderWithRouter({
      ui: <DecisionCard verdict="changes_requested" refusal={refusal} postId={postId} />,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(refusal.text);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Retour au tableau de bord',
    ]);
  });

  it('gives the focus to « Votre décision » when the form comes back after a cancellation', async () => {
    await renderWithRouter({ ui: <DecisionCard firstName="Hugo" isReopened /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Votre décision' })).toHaveFocus();
    expect(commentBox()).toHaveValue('');
  });

  it('leaves the focus alone on a first form', async () => {
    await renderWithRouter({ ui: <DecisionCard firstName="Hugo" /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Votre décision' })).not.toHaveFocus();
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
