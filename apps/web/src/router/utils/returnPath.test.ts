import { describe, expect, it } from 'vitest';

import { isReturnPath, parseLoginSearch, toLoginSearch } from './returnPath';

describe('isReturnPath', () => {
  it.each([
    '/',
    '/brouillons',
    '/calendrier?vue=semaine',
    '/publier/7f3a#texte',
    '/comptes/maison-lumen-facebook',
    '/recherche?q=//pas-un-site',
  ])('accepts the page %j', (path) => {
    expect(isReturnPath(path)).toBe(true);
  });

  it.each([
    '//evil.example',
    '//evil.example/brouillons',
    '/\\evil.example',
    '/\\/evil.example',
    'https://evil.example',
    'javascript:alert(1)',
    'brouillons',
    '?vue=semaine',
    ' /brouillons',
    '',
  ])('refuses %j, which is not a page of the app', (path) => {
    expect(isReturnPath(path)).toBe(false);
  });

  it.each([undefined, null, 42, true, ['/brouillons'], { path: '/brouillons' }])(
    'refuses the value %j, which is not a text',
    (value) => {
      expect(isReturnPath(value)).toBe(false);
    },
  );
});

describe('toLoginSearch', () => {
  it('keeps a page of the app', () => {
    expect(toLoginSearch('/calendrier?vue=semaine')).toEqual({ retour: '/calendrier?vue=semaine' });
  });

  it('leaves out the dashboard, where the sign-in leads anyway', () => {
    expect(toLoginSearch('/')).toEqual({});
  });

  it.each(['//evil.example', 'https://evil.example', '', undefined, null, 3])(
    'leaves out %j',
    (value) => {
      expect(toLoginSearch(value)).toEqual({});
    },
  );
});

describe('parseLoginSearch', () => {
  it('reads the page to go back to', () => {
    expect(parseLoginSearch({ retour: '/brouillons' })).toEqual({ retour: '/brouillons' });
  });

  it('sets a page that would leave the app to undefined, over the value of the address', () => {
    const search = parseLoginSearch({ retour: '//evil.example' });

    expect(search).toHaveProperty('retour', undefined);
    expect({ retour: '//evil.example', ...search }.retour).toBeUndefined();
  });

  it('sets a value that the router parsed as another type to undefined', () => {
    expect(parseLoginSearch({ retour: 1234 })).toHaveProperty('retour', undefined);
  });

  it('drops the other search parameters', () => {
    expect(parseLoginSearch({ retour: '/brouillons', vue: 'semaine' })).toEqual({
      retour: '/brouillons',
    });
  });

  it('reads the reason of a failed sign-in with Google, with or without a page', () => {
    expect(parseLoginSearch({ echec: 'compte-inconnu', retour: '/brouillons' })).toEqual({
      retour: '/brouillons',
      echec: 'compte-inconnu',
    });
    expect(parseLoginSearch({ echec: 'refus' })).toEqual({ echec: 'refus' });
  });

  it.each([['access_denied'], ['Refus'], [404], [['refus']]])(
    'sets the unknown reason %j to undefined, over the value of the address',
    (echec) => {
      const search = parseLoginSearch({ echec });

      expect(search).toHaveProperty('echec', undefined);
      expect({ echec, ...search }.echec).toBeUndefined();
    },
  );

  it('gives nothing without parameters', () => {
    expect(parseLoginSearch({})).toEqual({});
  });
});
