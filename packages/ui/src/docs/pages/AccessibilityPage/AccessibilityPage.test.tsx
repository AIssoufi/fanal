import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { AccessibilityPage } from './AccessibilityPage';

describe('AccessibilityPage', () => {
  it('shows the guarantees of the README, then how to check them', async () => {
    const { container } = render(<AccessibilityPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Accessibilité' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Cibles de 44 px (48 sur téléphone), contraste de 4,5:1, focus visible. Chaque story ' +
          'passe axe sans violation.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Focus clavier visible/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Le vérifier' })).toBeInTheDocument();
    expect(screen.getByText('pnpm --filter @fanal/ui test')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps the steps without the README', () => {
    render(<AccessibilityPage readme="" />);

    expect(screen.queryByText(/Focus clavier visible/)).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Le vérifier' })).toBeInTheDocument();
  });
});
