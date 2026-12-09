import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { AddressUnreachable } from './AddressUnreachable';
import * as styles from './AddressUnreachable.css';

/** Message of an address that the API could not give. */
const UNREACHABLE = 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';

describe('AddressUnreachable', () => {
  it('tells the server does not answer as an alert, with « Réessayer », without violation', async () => {
    const { container } = render(<AddressUnreachable />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(UNREACHABLE);
    const button = screen.getByRole('button', { name: 'Réessayer' });
    expect(alert).toContainElement(button);
    expect(button).toHaveClass(styles.retry);
    expect(button).not.toHaveAttribute('aria-busy', 'true');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('reads the address again on « Réessayer », and stays harmless without onRetry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<AddressUnreachable onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<AddressUnreachable />);
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('keeps « Réessayer » busy and focusable while it reads, ignoring new presses', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<AddressUnreachable isRetrying onRetry={onRetry} />);
    const button = screen.getByRole('button', { name: 'Réessayer' });

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeEnabled();

    await user.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
