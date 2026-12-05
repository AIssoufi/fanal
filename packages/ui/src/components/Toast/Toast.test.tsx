import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TOAST_TONES } from './constants';
import { Toast } from './Toast';
import { toastRecipe } from './Toast.css';
import type { ToastTone } from './types';

describe('Toast', () => {
  it.each([undefined, '', '   '])('renders nothing for the message %j', (message) => {
    const { container } = render(<Toast message={message} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('confirms politely, as a status', () => {
    render(<Toast message="Brouillon enregistré" />);

    expect(screen.getByRole('status')).toHaveTextContent('Brouillon enregistré');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tells a title above the message', () => {
    render(
      <Toast
        title="Bienvenue, Léa"
        message="Vous avez rejoint Maison Lumen avec le rôle rédacteur."
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Bienvenue, LéaVous avez rejoint Maison Lumen avec le rôle rédacteur.',
    );
    expect(screen.getByText('Bienvenue, Léa')).toBeVisible();
  });

  it.each(['', '   '])('leaves out the blank title %j', (title) => {
    render(<Toast title={title} message="Brouillon enregistré" />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Brouillon enregistré$/u);
  });

  it('renders nothing with a title but no message', () => {
    const { container } = render(<Toast title="Bienvenue, Léa" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('reports an error at once, as an alert', () => {
    render(<Toast tone="error" message="Impossible d’enregistrer le brouillon." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Impossible d’enregistrer le brouillon.');
  });

  it('runs its action on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Toast message="Brouillon enregistré" actionLabel="Annuler" onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onAction).toHaveBeenCalledTimes(3);
  });

  it('leaves out an action without a label', () => {
    render(<Toast message="Brouillon enregistré" actionLabel="  " onAction={vi.fn()} />);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(TOAST_TONES)('applies the "%s" tone', (tone) => {
    render(<Toast message="Brouillon enregistré" tone={tone} />);

    expect(document.querySelector(`.${toastRecipe.classNames.variants.tone[tone]}`)).not.toBeNull();
  });

  it('keeps the default look and role for an unknown tone', () => {
    render(<Toast message="Brouillon enregistré" tone={'warning' as ToastTone} />);

    const toast = screen.getByRole('status');
    expect(toast).toHaveClass(toastRecipe.classNames.base);
    expect(toast).not.toHaveClass(toastRecipe.classNames.variants.tone.error);
  });
});
