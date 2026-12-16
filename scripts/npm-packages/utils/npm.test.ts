import { describe, expect, it } from 'vitest';

import {
  parseRegistryVersions,
  readSingleViewResult,
  registryPackageUrl,
  supportsStagedPublishing,
} from './npm.ts';

/** `dist` of one version, as `npm view` prints it. */
const dist = { tarball: 'https://registry.npmjs.org/@fanal/ui/-/ui-0.2.0.tgz' };

describe('supportsStagedPublishing', () => {
  it.each(['11.15.0', '11.21.3', '12.0.0', '12.2.3', '13.0.0-pre.1', ' 12.2.3\n'])(
    'accepts npm %j',
    (version) => {
      expect(supportsStagedPublishing(version)).toBe(true);
    },
  );

  it.each(['11.14.9', '11.5.1', '10.9.4', '9.2.0', '1.15.0'])('refuses npm %s', (version) => {
    expect(supportsStagedPublishing(version)).toBe(false);
  });

  it.each(['', 'npm', '11', '11.15', 'v11.15.0', 'eleven'])(
    'refuses the unreadable version %j',
    (version) => {
      expect(supportsStagedPublishing(version)).toBe(false);
    },
  );
});

describe('registryPackageUrl', () => {
  it('encodes the slash of a scoped name', () => {
    expect(registryPackageUrl('@fanal/ui')).toBe('https://registry.npmjs.org/@fanal%2fui');
  });

  it('leaves a name without scope as it is', () => {
    expect(registryPackageUrl('react')).toBe('https://registry.npmjs.org/react');
  });
});

describe('parseRegistryVersions', () => {
  it('lists the versions of the package', () => {
    const metadata = {
      name: '@fanal/ui',
      'dist-tags': { latest: '0.3.0' },
      versions: { '0.0.0-stage': {}, '0.2.0': {}, '0.3.0': {} },
    };

    expect(parseRegistryVersions(metadata)).toEqual(['0.0.0-stage', '0.2.0', '0.3.0']);
  });

  it('gives no version for a package that has none left', () => {
    expect(parseRegistryVersions({ name: '@fanal/ui', versions: {} })).toEqual([]);
  });

  it.each([
    ['metadata without versions', { name: '@fanal/ui' }],
    ['versions as an array', { versions: ['0.2.0'] }],
    ['versions set to null', { versions: null }],
    ['versions as a string', { versions: '0.2.0' }],
    ['an error body', { error: 'Not found' }],
    ['null', null],
    ['undefined', undefined],
    ['a string', 'Not found'],
  ])('fails on %s', (_label, metadata) => {
    expect(() => parseRegistryVersions(metadata)).toThrow('without the versions');
  });
});

describe('readSingleViewResult', () => {
  it('takes the result out of the array of npm 11 and later', () => {
    expect(readSingleViewResult([dist])).toBe(dist);
  });

  it('keeps the result that older versions of npm print alone', () => {
    expect(readSingleViewResult(dist)).toBe(dist);
  });

  it('gives nothing for an empty array', () => {
    expect(readSingleViewResult([])).toBeUndefined();
  });

  it('gives nothing for the results of several versions', () => {
    expect(readSingleViewResult([dist, dist])).toBeUndefined();
  });

  it.each([null, undefined, 'dist', 0])('passes %j through', (output) => {
    expect(readSingleViewResult(output)).toBe(output);
  });
});
