import { describe, expect, it } from 'vitest';

import { pickPreloadedFonts } from './preloadFonts';

/** Files of a build, fonts of every weight and subset among them. */
const FILE_NAMES = [
  'assets/index-BUnR8EIC.js',
  'assets/inter-latin-400-normal-C38fXH4l.woff2',
  'assets/inter-latin-400-normal-BOOGhInR.woff',
  'assets/inter-latin-ext-400-normal-C1nco_9b.woff2',
  'assets/inter-latin-500-normal-Cerq10X2.woff2',
  'assets/inter-latin-600-normal-LgqL8muc.woff2',
  'assets/inter-latin-600-italic-Xy12_ab.woff2',
  'assets/space-grotesk-latin-600-normal-DjKNqYRj.woff2',
  'assets/space-grotesk-latin-700-normal-a1B2c3D4.woff2',
];

describe('pickPreloadedFonts', () => {
  it('picks the latin files of the three fonts of the first screen', () => {
    expect(pickPreloadedFonts({ fileNames: FILE_NAMES })).toEqual([
      '/assets/inter-latin-400-normal-C38fXH4l.woff2',
      '/assets/inter-latin-600-normal-LgqL8muc.woff2',
      '/assets/space-grotesk-latin-600-normal-DjKNqYRj.woff2',
    ]);
  });

  it.each([
    ['/fanal/', '/fanal/assets/inter-latin-400-normal-C38fXH4l.woff2'],
    ['/fanal', '/fanal/assets/inter-latin-400-normal-C38fXH4l.woff2'],
    ['', '/assets/inter-latin-400-normal-C38fXH4l.woff2'],
  ])('writes the addresses under the base %j', (base, address) => {
    expect(
      pickPreloadedFonts({ fileNames: ['assets/inter-latin-400-normal-C38fXH4l.woff2'], base }),
    ).toEqual([address]);
  });

  it.each([
    [[]],
    [['assets/index-BUnR8EIC.js']],
    [['assets/inter-latin-400-normal-C38fXH4l.woff2.map']],
    [['assets/myinter-latin-400-normal-C38fXH4l.woff2']],
  ])('picks nothing among %j', (fileNames) => {
    expect(pickPreloadedFonts({ fileNames })).toEqual([]);
  });
});
