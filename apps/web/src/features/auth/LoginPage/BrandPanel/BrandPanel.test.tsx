import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { BrandPanel } from './BrandPanel';

describe('BrandPanel', () => {
  it('shows the brand and the promise of the Login mockup in a region named Fanal', async () => {
    const { container } = render(<BrandPanel />);

    const region = screen.getByRole('region', { name: 'Fanal' });
    expect(region).toHaveTextContent('Fanal');
    expect(region).toHaveTextContent('Écrire une fois, publier partout, au bon moment.');
    expect(region).toHaveTextContent(
      'Préparez vos publications pour Facebook, LinkedIn, YouTube, TikTok et X depuis un seul endroit.',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps its drawings away from assistive technologies', () => {
    const { container } = render(<BrandPanel />);

    container.querySelectorAll('svg').forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
