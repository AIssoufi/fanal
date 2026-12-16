import { describe, expect, it } from 'vitest';

import { hasProvenance } from './provenance.ts';

/** `dist` of a version published with provenance, as `npm view` prints it. */
const DIST_WITH_PROVENANCE = {
  tarball: 'https://registry.npmjs.org/@fanal/ui/-/ui-0.2.0.tgz',
  attestations: {
    url: 'https://registry.npmjs.org/-/npm/v1/attestations/@fanal%2fui@0.2.0',
    provenance: { predicateType: 'https://slsa.dev/provenance/v1' },
  },
};

describe('hasProvenance', () => {
  it('finds the SLSA provenance of a version published from the CI', () => {
    expect(hasProvenance(DIST_WITH_PROVENANCE)).toBe(true);
  });

  it('accepts another version of the SLSA predicate', () => {
    const dist = {
      attestations: { provenance: { predicateType: 'https://slsa.dev/provenance/v0.2' } },
    };

    expect(hasProvenance(dist)).toBe(true);
  });

  it('finds none in a version published without attestations', () => {
    expect(hasProvenance({ tarball: DIST_WITH_PROVENANCE.tarball })).toBe(false);
  });

  it('finds none when the attestations hold no provenance', () => {
    expect(hasProvenance({ attestations: { url: DIST_WITH_PROVENANCE.attestations.url } })).toBe(
      false,
    );
  });

  it('finds none in another kind of predicate', () => {
    const dist = { attestations: { provenance: { predicateType: 'https://example.com/other' } } };

    expect(hasProvenance(dist)).toBe(false);
  });

  it.each([
    ['a missing predicate type', { attestations: { provenance: {} } }],
    ['a predicate type that is no string', { attestations: { provenance: { predicateType: 1 } } }],
    ['provenance that is no object', { attestations: { provenance: 'yes' } }],
    ['attestations that are an array', { attestations: [] }],
    ['attestations set to null', { attestations: null }],
    ['an empty object', {}],
    ['null', null],
    ['undefined', undefined],
    ['a string', 'dist'],
    ['an array', [DIST_WITH_PROVENANCE]],
  ])('finds none in %s', (_label, dist) => {
    expect(hasProvenance(dist)).toBe(false);
  });
});
