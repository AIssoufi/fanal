import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { copyFiles } from './copyFiles';

describe('copyFiles', () => {
  let root = '';
  let from = '';

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'copy-files-'));
    from = join(root, 'from');
    mkdirSync(from);
    writeFileSync(join(from, 'a.woff2'), 'a');
    writeFileSync(join(from, 'b.woff2'), 'b');
    writeFileSync(join(from, 'c.woff2'), 'c');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('copies the named files alone, into a folder it makes', () => {
    const to = join(root, 'cache', 'fonts');

    const copies = copyFiles({ from, to, files: ['a.woff2', 'c.woff2'] });

    expect(copies).toEqual([join(to, 'a.woff2'), join(to, 'c.woff2')]);
    expect(readdirSync(to).sort()).toEqual(['a.woff2', 'c.woff2']);
    expect(readFileSync(join(to, 'c.woff2'), 'utf8')).toBe('c');
  });

  it('replaces an older copy', () => {
    const to = join(root, 'to');
    copyFiles({ from, to, files: ['a.woff2'] });
    writeFileSync(join(from, 'a.woff2'), 'new');

    copyFiles({ from, to, files: ['a.woff2'] });

    expect(readFileSync(join(to, 'a.woff2'), 'utf8')).toBe('new');
  });

  it('makes the folder and copies nothing without files', () => {
    const to = join(root, 'empty');

    expect(copyFiles({ from, to })).toEqual([]);
    expect(copyFiles({ from, to, files: [] })).toEqual([]);
    expect(readdirSync(to)).toEqual([]);
  });

  it('throws on a missing file', () => {
    expect(() => copyFiles({ from, to: join(root, 'to'), files: ['missing.woff2'] })).toThrow(
      /ENOENT/,
    );
  });

  it.each(['../a.woff2', 'sub/a.woff2', ''])(
    'throws on the name %j, which is not a file name',
    (file) => {
      expect(() => copyFiles({ from, to: join(root, 'to'), files: [file] })).toThrow(
        'Expected a file name without a folder',
      );
    },
  );
});
