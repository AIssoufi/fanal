import { describe, expect, it } from 'vitest';

import { readComponentDocs, toTokenSwatch } from './docsParameters';

/** What the page reads without any parameter. */
const EMPTY_DOCS = {
  description: '',
  usage: { do: [], dont: [] },
  a11y: [],
  tokens: [],
  variantColumns: 4,
};

describe('readComponentDocs', () => {
  it('reads the fields of the page from parameters.docs', () => {
    expect(
      readComponentDocs({
        page: () => null,
        description: { component: ' Déclenche une action. ' },
        usage: { do: ['Une seule action principale.'], dont: ['Deux boutons principaux.'] },
        a11y: ['Élément `button` natif.'],
        tokens: ['accent', 'control-lg'],
        variantColumns: 2,
      }),
    ).toEqual({
      description: 'Déclenche une action.',
      usage: { do: ['Une seule action principale.'], dont: ['Deux boutons principaux.'] },
      a11y: ['Élément `button` natif.'],
      tokens: ['accent', 'control-lg'],
      variantColumns: 2,
    });
  });

  it('reads missing parameters as empty, with four columns', () => {
    expect(readComponentDocs(undefined)).toEqual(EMPTY_DOCS);
    expect(readComponentDocs(null)).toEqual(EMPTY_DOCS);
    expect(readComponentDocs({})).toEqual(EMPTY_DOCS);
    expect(readComponentDocs('docs')).toEqual(EMPTY_DOCS);
    expect(readComponentDocs(['a11y'])).toEqual(EMPTY_DOCS);
  });

  it('leaves out the malformed and blank entries', () => {
    expect(
      readComponentDocs({
        description: 'Déclenche une action.',
        usage: { do: 'Une seule action.', dont: [42, '  ', 'À éviter.'] },
        a11y: [null, 'Focus visible.'],
        tokens: ['accent', 'accent', 7, ''],
      }),
    ).toEqual({
      ...EMPTY_DOCS,
      usage: { do: [], dont: ['À éviter.'] },
      a11y: ['Focus visible.'],
      tokens: ['accent'],
    });
  });

  it('ignores the `mockup` parameter that a story may still have', () => {
    expect(readComponentDocs({ mockup: 'Boutons.dc.html' })).toEqual(EMPTY_DOCS);
  });

  it('keeps four columns for a number of columns out of the grid', () => {
    for (const variantColumns of [0, 5, 2.5, -1, Number.NaN, '2', null]) {
      expect(readComponentDocs({ variantColumns }).variantColumns).toBe(4);
    }
    expect(readComponentDocs({ variantColumns: 1 }).variantColumns).toBe(1);
  });
});

describe('toTokenSwatch', () => {
  it('gives the light color of a color token', () => {
    expect(toTokenSwatch('accent')).toEqual({ name: 'accent', color: '#0F6B60' });
    expect(toTokenSwatch('on-danger-strong')).toEqual({
      name: 'on-danger-strong',
      color: '#FFFFFF',
    });
  });

  it('gives no color for a token that is not a color, or an unknown name', () => {
    expect(toTokenSwatch('control-lg')).toEqual({ name: 'control-lg', color: '' });
    expect(toTokenSwatch('radius-md')).toEqual({ name: 'radius-md', color: '' });
    expect(toTokenSwatch('')).toEqual({ name: '', color: '' });
  });
});
