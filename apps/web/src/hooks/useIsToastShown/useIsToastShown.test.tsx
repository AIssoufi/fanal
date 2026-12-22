import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { ToastProvider } from '../../components/ToastProvider/ToastProvider';
import { useToast } from '../useToast/useToast';
import { useIsToastShown } from './useIsToastShown';

/** A button that shows a toast, and whether that toast is on screen. */
function Notifier() {
  const { showToast } = useToast();
  const [id, setId] = useState<string>();
  const isShown = useIsToastShown(id);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setId(
            showToast({ message: 'Déplacée', actionLabel: 'Annuler', onAction: () => undefined }),
          );
        }}
      >
        Montrer
      </button>
      <output>{isShown ? 'à l’écran' : 'absent'}</output>
    </>
  );
}

describe('useIsToastShown', () => {
  it('follows the toast until it goes away', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <Notifier />
      </ToastProvider>,
    );
    expect(screen.getByText('absent')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Montrer' }));
    expect(screen.getByText('à l’écran')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(screen.getByText('absent')).toBeInTheDocument();
  });

  it('finds no toast outside the provider', async () => {
    render(<Notifier />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Montrer' }));

    expect(screen.getByText('absent')).toBeInTheDocument();
  });
});
