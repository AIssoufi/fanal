import { parseArgs } from 'node:util';

import { REGISTRY_OPTION, TARBALLS_OPTION } from '../constants.ts';
import type { CheckOptions, PublishOptions } from '../types.ts';

/**
 * Reads the options of `pnpm packages:check`.
 *
 * - No option: packs the packages of the repository and checks their tarballs.
 * - `--tarballs <folder>`: the same, then keeps the checked tarballs in that folder, for their
 *   publication.
 * - `--registry`: installs from npm the versions that the `package.json` of the packages give,
 *   to check a publication.
 *
 * @param args - Arguments of the command, without `node` and the script.
 * @returns The options of the check.
 * @throws {TypeError} On an unknown option, a positional argument or a `--tarballs` without its
 *   folder (from `parseArgs`).
 * @throws {Error} When `--tarballs` and `--registry` are both given, or the folder is empty.
 * @example
 * readCheckOptions(['--tarballs', '/tmp/npm']);
 * // { source: 'tarballs', tarballsFolder: '/tmp/npm' }
 */
export function readCheckOptions(args: readonly string[]): CheckOptions {
  const { values } = parseArgs({
    args: [...args],
    options: {
      [REGISTRY_OPTION]: { type: 'boolean' },
      [TARBALLS_OPTION]: { type: 'string' },
    },
    strict: true,
    allowPositionals: false,
  });
  const tarballsFolder = values[TARBALLS_OPTION];
  const fromRegistry = values[REGISTRY_OPTION] === true;

  if (tarballsFolder === undefined) {
    return { source: fromRegistry ? 'registry' : 'tarballs' };
  }
  if (fromRegistry) {
    throw new Error(`--${TARBALLS_OPTION} keeps packed tarballs: --${REGISTRY_OPTION} packs none.`);
  }
  if (tarballsFolder.trim() === '') {
    throw new Error(`--${TARBALLS_OPTION} needs the folder that receives the tarballs.`);
  }
  return { source: 'tarballs', tarballsFolder };
}

/**
 * Reads the options of `pnpm packages:publish`: the folder of the checked tarballs, the one
 * `pnpm packages:check --tarballs <folder>` filled.
 *
 * @param args - Arguments of the command, without `node` and the script.
 * @returns The options of the publication.
 * @throws {TypeError} On an option (from `parseArgs`).
 * @throws {Error} When there is no folder, an empty one or more than one.
 * @example readPublishOptions(['/tmp/npm']) // { tarballsFolder: '/tmp/npm' }
 */
export function readPublishOptions(args: readonly string[]): PublishOptions {
  const { positionals } = parseArgs({
    args: [...args],
    options: {},
    strict: true,
    allowPositionals: true,
  });
  const [tarballsFolder, ...extra] = positionals;
  const hasOneFolder = tarballsFolder !== undefined && tarballsFolder.trim() !== '';
  if (!hasOneFolder || extra.length > 0) {
    throw new Error('Give the folder of the checked tarballs, and nothing else.');
  }
  return { tarballsFolder };
}
