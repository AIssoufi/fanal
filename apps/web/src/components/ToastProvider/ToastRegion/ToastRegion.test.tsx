import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import type { ToastEntry } from '../types';
import { ToastRegion } from './ToastRegion';

/** Toasts of the SystemFeedback mockup, oldest first. */
const TOASTS: ToastEntry[] = [
  { id: 'toast-1', message: 'Brouillon enregistré', actionLabel: 'Annuler' },
  {
    id: 'toast-2',
    message: 'Publication programmée pour le jeudi 10 décembre à 09 h 30',
    actionLabel: 'Voir',
  },
  {
    id: 'toast-3',
    tone: 'error',
    message: 'Impossible d’enregistrer le brouillon.',
    actionLabel: 'Réessayer',
    onAction: () => undefined,
  },
];

describe('ToastRegion', () => {
  it('stays in the page, empty, without props', () => {
    render(<ToastRegion />);

    expect(screen.getByRole('region', { name: 'Notifications' })).toBeEmptyDOMElement();
  });

  it('shows the toasts in order, the newest last', () => {
    render(<ToastRegion toasts={TOASTS} />);

    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(
      within(region)
        .getAllByRole('status')
        .map((toast) => toast.textContent),
    ).toEqual([
      'Brouillon enregistréAnnuler',
      'Publication programmée pour le jeudi 10 décembre à 09 h 30Voir',
    ]);
    expect(within(region).getByRole('alert')).toHaveTextContent(
      'Impossible d’enregistrer le brouillon.',
    );
  });

  it('dismisses the toast whose action is pressed', () => {
    const onDismiss = vi.fn();
    render(<ToastRegion toasts={TOASTS} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole('button', { name: 'Voir' }));

    expect(onDismiss).toHaveBeenCalledWith('toast-2');
  });

  it('has no axe violation', async () => {
    const { container } = render(
      <main>
        <ToastRegion toasts={TOASTS} />
      </main>,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
