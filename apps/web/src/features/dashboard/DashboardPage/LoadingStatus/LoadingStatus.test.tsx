import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { LoadingStatus } from './LoadingStatus';

describe('LoadingStatus', () => {
  it('says that the data loads, after its mark, without props', async () => {
    const { container } = render(<LoadingStatus />);

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des données…');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('offers to retry once the loading is slow', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container } = render(<LoadingStatus isSlow onRetry={onRetry} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Le chargement prend plus de temps que prévu.',
    );
    expect(container.querySelector('svg')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(onRetry).toHaveBeenCalledOnce();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps « Réessayer » harmless without a handler', async () => {
    const user = userEvent.setup();
    render(<LoadingStatus isSlow />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
});
