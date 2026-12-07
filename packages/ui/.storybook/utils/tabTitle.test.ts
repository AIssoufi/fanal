import { describe, expect, it } from 'vitest';

import { formatTabTitle } from './tabTitle';

describe('formatTabTitle', () => {
  it.each([
    ['Composants / Actions / Button - Principal ⋅ Storybook', 'Button · Principal – Fanal UI'],
    ['Composants / Retours / Dialog - Alerte ⋅ Storybook', 'Dialog · Alerte – Fanal UI'],
    ['Fondations / Icônes - Galerie ⋅ Storybook', 'Icônes · Galerie – Fanal UI'],
    ['Accueil - Documentation ⋅ Storybook', 'Accueil – Fanal UI'],
    ['Composants / Actions / Button - Documentation ⋅ Storybook', 'Button – Fanal UI'],
    [
      'Fondations / Espacements et rayons - Documentation ⋅ Storybook',
      'Espacements et rayons – Fanal UI',
    ],
    ['Réglages ⋅ Storybook', 'Réglages – Fanal UI'],
    ['Fondations / Couleurs - Couleurs ⋅ Storybook', 'Couleurs – Fanal UI'],
    ['Composants / Retours / Spinner - Principal ⋅ Storybook', 'Spinner · Principal – Fanal UI'],
  ])('turns « %s » into « %s »', (title, expected) => {
    expect(formatTabTitle(title)).toBe(expected);
  });

  it('keeps a name that holds the separator of Storybook', () => {
    expect(formatTabTitle('Composants / Données / Card - Carte - statistique ⋅ Storybook')).toBe(
      'Card · Carte - statistique – Fanal UI',
    );
  });

  it('gives the name of the kit while no entry is open, or without a title', () => {
    expect(formatTabTitle('Storybook')).toBe('Fanal UI');
    expect(formatTabTitle('')).toBe('Fanal UI');
    expect(formatTabTitle('   ')).toBe('Fanal UI');
    expect(formatTabTitle(null)).toBe('Fanal UI');
    expect(formatTabTitle(undefined)).toBe('Fanal UI');
  });

  it('gives the name of the kit for a title of Storybook with an empty entry', () => {
    expect(formatTabTitle(' - Principal ⋅ Storybook')).toBe('Fanal UI');
  });

  it('leaves a title it already turned, or another one, as it is', () => {
    expect(formatTabTitle('Button · Principal – Fanal UI')).toBe('Button · Principal – Fanal UI');
    expect(formatTabTitle('Ma page')).toBe('Ma page');
  });
});
