import { describe, expect, it } from 'vitest';

import { readCheckOptions, readPublishOptions } from './options.ts';

describe('readCheckOptions', () => {
  it('packs the packages when no option is given', () => {
    expect(readCheckOptions([])).toEqual({ source: 'tarballs' });
  });

  it('keeps the tarballs in the folder of --tarballs', () => {
    expect(readCheckOptions(['--tarballs', '/tmp/npm-tarballs'])).toEqual({
      source: 'tarballs',
      tarballsFolder: '/tmp/npm-tarballs',
    });
  });

  it('accepts the folder after an equals sign', () => {
    expect(readCheckOptions(['--tarballs=out/npm'])).toEqual({
      source: 'tarballs',
      tarballsFolder: 'out/npm',
    });
  });

  it('installs from the registry with --registry', () => {
    expect(readCheckOptions(['--registry'])).toEqual({ source: 'registry' });
  });

  it('refuses --tarballs without its folder', () => {
    expect(() => readCheckOptions(['--tarballs'])).toThrow(/--tarballs/);
  });

  it('refuses an option given as the folder of --tarballs', () => {
    expect(() => readCheckOptions(['--tarballs', '--registry'])).toThrow(/--tarballs/);
  });

  it('refuses an empty folder', () => {
    expect(() => readCheckOptions(['--tarballs', '  '])).toThrow('needs the folder');
  });

  it('refuses --tarballs with --registry', () => {
    expect(() => readCheckOptions(['--registry', '--tarballs', 'out'])).toThrow(
      '--registry packs none',
    );
  });

  it('refuses an unknown option', () => {
    expect(() => readCheckOptions(['--publish'])).toThrow(/--publish/);
  });

  it('refuses a positional argument', () => {
    expect(() => readCheckOptions(['out'])).toThrow(/out/);
  });
});

describe('readPublishOptions', () => {
  it('reads the folder of the tarballs', () => {
    expect(readPublishOptions(['/tmp/npm-tarballs'])).toEqual({
      tarballsFolder: '/tmp/npm-tarballs',
    });
  });

  it('refuses a missing folder', () => {
    expect(() => readPublishOptions([])).toThrow('Give the folder');
  });

  it('refuses an empty folder', () => {
    expect(() => readPublishOptions([''])).toThrow('Give the folder');
  });

  it('refuses a second folder', () => {
    expect(() => readPublishOptions(['out/a', 'out/b'])).toThrow('Give the folder');
  });

  it('refuses an option', () => {
    expect(() => readPublishOptions(['--dry-run', 'out'])).toThrow(/--dry-run/);
  });
});
