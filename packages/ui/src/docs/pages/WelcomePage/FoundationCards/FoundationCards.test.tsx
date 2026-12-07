import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { COLOR_TOKENS } from '../../../tokenSource';
import { FoundationCards } from './FoundationCards';

describe('FoundationCards', () => {
  it('opens the four foundation pages, with the texts of the SbWelcome mockup', async () => {
    const { container } = render(<FoundationCards />);

    const links = screen.getAllByRole('link');
    const expectedNames = [
      `Couleurs${String(COLOR_TOKENS.length)} jetons, clair et sombre, avec leur usage.`,
      'TypographieSpace Grotesk pour les titres, Inter pour le texte.',
      'Espacements et rayonsÉchelle de 4 à 40 px, rayons de 5 à 18 px.',
      'IcônesTrait de 1,8, en 16, 20 et 24 px.',
    ];
    expect(links).toHaveLength(expectedNames.length);
    links.forEach((link, index) => {
      expect(link).toHaveAccessibleName(expectedNames[index]);
    });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      './?path=/story/fondations-couleurs',
      './?path=/story/fondations-typographie',
      './?path=/story/fondations-espacements-et-rayons',
      './?path=/story/fondations-icônes',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('draws the colors of the mockup from tokens.json', () => {
    render(<FoundationCards />);

    const swatches = screen
      .getAllByRole('link')[0]
      ?.querySelectorAll('[aria-hidden="true"] > span');
    expect(swatches).toHaveLength(6);
    expect(swatches?.[0]).toHaveStyle({ background: '#F4F5F3' });
  });

  it('counts what it gets, and draws nothing for a missing token', () => {
    render(<FoundationCards colors={[]} spacing={[]} radii={[]} />);

    expect(screen.getByText('0 jetons, clair et sombre, avec leur usage.')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(4);
  });
});
