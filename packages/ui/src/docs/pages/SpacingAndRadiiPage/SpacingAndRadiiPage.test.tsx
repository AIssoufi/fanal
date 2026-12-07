import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { RADIUS_TOKENS, SPACING_TOKENS } from '../../tokenSource';
import { SpacingAndRadiiPage } from './SpacingAndRadiiPage';

describe('SpacingAndRadiiPage', () => {
  it('shows every margin and radius of tokens.json', async () => {
    const { container } = render(<SpacingAndRadiiPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Espacements et rayons' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Échelle de 4 à 40 px, rayons de 5 à 18 px.')).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual(['Espacements', 'Rayons']);
    expect(screen.getAllByRole('row')).toHaveLength(
      SPACING_TOKENS.length + RADIUS_TOKENS.length + 2,
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps the title without margins or radii', () => {
    render(<SpacingAndRadiiPage spacing={[]} radii={[]} />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
