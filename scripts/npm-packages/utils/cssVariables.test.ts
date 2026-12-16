import { describe, expect, it } from 'vitest';

import { findUndefinedCssVariables } from './cssVariables.ts';

describe('findUndefinedCssVariables', () => {
  it('finds nothing when every variable read is declared', () => {
    const css =
      '.light{--ink:#15181c;--space-4:16px}.card{color:var(--ink);padding:var(--space-4)}';

    expect(findUndefinedCssVariables(css)).toEqual([]);
  });

  it('lists the variables read without a declaration, sorted and once each', () => {
    const css = '.a{color:var(--zeta)}.b{color:var(--alpha);border-color:var(--zeta)}';

    expect(findUndefinedCssVariables(css)).toEqual(['--alpha', '--zeta']);
  });

  it('accepts spaces in var() and around the colon of a declaration', () => {
    const css = ':root { --ink : #000; }\n.a { color: var( --ink ); }';

    expect(findUndefinedCssVariables(css)).toEqual([]);
  });

  it('reads the fallback of a variable as a use too', () => {
    const css = '.light{--ink:#000}.a{color:var(--ink, var(--missing))}';

    expect(findUndefinedCssVariables(css)).toEqual(['--missing']);
  });

  it('accepts a declaration that comes after the use', () => {
    expect(findUndefinedCssVariables('.a{color:var(--ink)}.light{--ink:#000}')).toEqual([]);
  });

  it('ignores declarations that nothing reads', () => {
    expect(findUndefinedCssVariables('.light{--unused:1px}')).toEqual([]);
  });

  it.each(['', '   ', '.a{color:red}', 'not css at all'])(
    'finds nothing in a style sheet without variables: %j',
    (css) => {
      expect(findUndefinedCssVariables(css)).toEqual([]);
    },
  );
});
