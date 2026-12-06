import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { PREVIEW_LINES_PROPERTY } from '../PreviewPost/constants';
import { FullPreview } from './FullPreview';

/** Accounts of the post of the FullPreview mockup: Facebook, LinkedIn and X. */
const CHOSEN = MOCK_ACCOUNTS.filter(({ network }) =>
  ['facebook', 'linkedin', 'x'].includes(network),
);

/** Text of the post of the tests. */
const BODY = 'Nos nouvelles suspensions en verre soufflé arrivent jeudi en boutique.';

describe('FullPreview', () => {
  it('renders closed without props', () => {
    render(<FullPreview />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows one column per network of the post, as the FullPreview mockup', async () => {
    render(
      <FullPreview
        open
        body={BODY}
        accounts={CHOSEN}
        mode="schedule"
        date="2026-12-10"
        time="09:30"
        primaryLabel="Programmer"
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Aperçu' });
    expect(within(dialog).getByText('Jeudi 10 décembre à 09 h 30 · 3 comptes')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Retour à l’édition' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Ordinateur' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog).getAllByRole('region')).toHaveLength(3);
    expect(within(dialog).getByRole('region', { name: 'Facebook' })).toBeInTheDocument();
    expect(within(dialog).getByRole('region', { name: 'LinkedIn' })).toBeInTheDocument();
    expect(within(dialog).getByRole('region', { name: 'X' })).toBeInTheDocument();
    expect(within(dialog).getAllByText(/ · 10 déc\. à 09 h 30$/u)).toHaveLength(3);
    expect(within(dialog).getByRole('button', { name: 'Programmer' })).toBeEnabled();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('draws the posts for a phone', async () => {
    render(<FullPreview open body={BODY} accounts={CHOSEN} />);
    const facebook = screen.getByRole('region', { name: 'Facebook' });
    const text = within(facebook).getByText((content) => content.startsWith(BODY));
    expect(text.style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('20');

    await userEvent.click(screen.getByRole('button', { name: 'Mobile' }));

    expect(screen.getByRole('button', { name: 'Mobile' })).toHaveAttribute('aria-pressed', 'true');
    expect(text.style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('6');
  });

  it('asks for an account when the post has none', () => {
    render(<FullPreview open mode="now" />);

    expect(screen.getByText('aucun compte')).toBeInTheDocument();
    expect(
      screen.getByText('Sélectionnez au moins un compte pour voir l’aperçu.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('goes back to the editor by its button or Escape', async () => {
    const onClose = vi.fn();
    render(<FullPreview open accounts={CHOSEN} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Retour à l’édition' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('goes back under the label of the screen that opened it', async () => {
    const onClose = vi.fn();
    render(
      <FullPreview open accounts={CHOSEN} backLabel="Retour au calendrier" onClose={onClose} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Retour au calendrier' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Retour à l’édition' })).toBeNull();
  });

  it('runs the primary action of the mode, unless it waits', async () => {
    const onPrimary = vi.fn();
    const { rerender } = render(
      <FullPreview
        open
        accounts={CHOSEN}
        primaryLabel="Publier maintenant"
        onPrimary={onPrimary}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Publier maintenant' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);

    rerender(
      <FullPreview
        open
        accounts={CHOSEN}
        primaryLabel="Publier maintenant"
        onPrimary={onPrimary}
        primaryDisabled
      />,
    );
    expect(screen.getByRole('button', { name: 'Publier maintenant' })).toBeDisabled();
  });

  it('leaves out the primary action for a reader', () => {
    render(<FullPreview open accounts={CHOSEN} />);

    const buttons = screen.getAllByRole('button').map((button) => button.textContent);
    expect(buttons).toEqual(['Retour à l’édition', 'Ordinateur', 'Mobile']);
  });
});
