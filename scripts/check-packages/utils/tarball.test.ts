import { describe, expect, it } from 'vitest';

import type { PackageManifest } from '../types.ts';
import { findTarballProblems, listExportTargets, toPackagePath } from './tarball.ts';

/** Manifest of a package that can be published, as the tests change it. */
const VALID_MANIFEST: PackageManifest = {
  name: '@fanal/example',
  version: '0.1.0',
  license: 'PolyForm-Noncommercial-1.0.0',
  exports: {
    '.': { types: './dist/index.d.ts', default: './dist/index.js' },
    './style.css': './dist/style.css',
  },
  dependencies: { '@fanal/tokens': '^0.1.0' },
  peerDependencies: { react: '^19.0.0' },
};

/** Files of the tarball of {@link VALID_MANIFEST}, as `tar -tzf` lists them. */
const VALID_FILES = [
  'package/package.json',
  'package/LICENSE',
  'package/README.md',
  'package/dist/index.d.ts',
  'package/dist/index.js',
  'package/dist/style.css',
];

describe('listExportTargets', () => {
  it('lists the paths of subpaths and conditions, at any depth', () => {
    const exportsField = {
      '.': { types: './dist/index.d.ts', import: { default: './dist/index.js' } },
      './fonts': './dist/fonts.js',
    };

    expect(listExportTargets(exportsField)).toEqual([
      './dist/index.d.ts',
      './dist/index.js',
      './dist/fonts.js',
    ]);
  });

  it('reads an exports field that is a single path', () => {
    expect(listExportTargets('./dist/index.js')).toEqual(['./dist/index.js']);
  });

  it.each([undefined, null, 42, true, {}, []])('lists nothing for %j', (exportsField) => {
    expect(listExportTargets(exportsField)).toEqual([]);
  });

  it('skips the values that are not paths', () => {
    expect(listExportTargets({ '.': './dist/index.js', './private': null })).toEqual([
      './dist/index.js',
    ]);
  });
});

describe('toPackagePath', () => {
  it('removes the package folder of npm', () => {
    expect(toPackagePath('package/dist/index.js')).toBe('dist/index.js');
  });

  it.each(['dist/index.js', '', 'packages/x.js'])('keeps %j as it is', (file) => {
    expect(toPackagePath(file)).toBe(file);
  });
});

describe('findTarballProblems', () => {
  it('finds nothing in a tarball that can be published', () => {
    expect(findTarballProblems({ files: VALID_FILES, manifest: VALID_MANIFEST })).toEqual([]);
  });

  it('accepts paths without the package folder', () => {
    const files = VALID_FILES.map(toPackagePath);

    expect(findTarballProblems({ files, manifest: VALID_MANIFEST })).toEqual([]);
  });

  it('refuses a private package', () => {
    const manifest = { ...VALID_MANIFEST, private: true };

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual([
      'The package is private: npm refuses to publish it.',
    ]);
  });

  it.each([undefined, ''])('asks for a license field when it is %j', (license) => {
    const manifest = { ...VALID_MANIFEST, license };

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual(['No license field.']);
  });

  it('asks for the license and the readme files', () => {
    const files = VALID_FILES.filter((file) => !/LICENSE|README/.test(file));

    expect(findTarballProblems({ files, manifest: VALID_MANIFEST })).toEqual([
      'Missing file: LICENSE.',
      'Missing file: README.md.',
    ]);
  });

  it('asks for an exports field', () => {
    const manifest = { ...VALID_MANIFEST, exports: undefined };

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual(['No exports field.']);
  });

  it('finds an export that points to a file the tarball lacks, such as a source', () => {
    const manifest = { ...VALID_MANIFEST, exports: { '.': './src/index.ts' } };

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual([
      'An export points to a file the tarball lacks: ./src/index.ts.',
    ]);
  });

  it('finds the files outside the build, such as sources, tests and stories', () => {
    const files = [
      ...VALID_FILES,
      'package/src/index.ts',
      'package/src/Button.test.tsx',
      'package/vite.config.ts',
    ];

    expect(findTarballProblems({ files, manifest: VALID_MANIFEST })).toEqual([
      'Unexpected file: src/index.ts.',
      'Unexpected file: src/Button.test.tsx.',
      'Unexpected file: vite.config.ts.',
    ]);
  });

  it('finds the dependencies that keep the workspace protocol, in each field', () => {
    const manifest = {
      ...VALID_MANIFEST,
      dependencies: { '@fanal/tokens': 'workspace:^' },
      peerDependencies: { react: '^19.0.0' },
      optionalDependencies: { '@fanal/extra': 'workspace:*' },
    };

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual([
      'A dependency keeps the workspace protocol: dependencies: @fanal/tokens@workspace:^.',
      'A dependency keeps the workspace protocol: optionalDependencies: @fanal/extra@workspace:*.',
    ]);
  });

  it('ignores dependency fields and ranges of the wrong type, from a broken manifest', () => {
    const manifest = {
      ...VALID_MANIFEST,
      dependencies: 'workspace:^',
      peerDependencies: { react: 19, '@fanal/tokens': null },
      optionalDependencies: null,
    } as unknown as PackageManifest;

    expect(findTarballProblems({ files: VALID_FILES, manifest })).toEqual([]);
  });

  it('lists every problem of an empty tarball with an empty manifest', () => {
    expect(findTarballProblems({ files: [], manifest: {} })).toEqual([
      'No license field.',
      'Missing file: package.json.',
      'Missing file: LICENSE.',
      'Missing file: README.md.',
      'No exports field.',
    ]);
  });
});
