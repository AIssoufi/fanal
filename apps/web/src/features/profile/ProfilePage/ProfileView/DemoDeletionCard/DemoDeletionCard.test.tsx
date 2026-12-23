import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { DemoDeletionCard } from './DemoDeletionCard';

describe('DemoDeletionCard', () => {
  it('tells that the shared account of the demo cannot be deleted, without a button', async () => {
    const { container } = render(<DemoDeletionCard />);

    expect(screen.getByRole('heading', { name: 'Supprimer mon compte' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Compte de démonstration partagé : il ne se supprime pas et revient à zéro chaque nuit.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
