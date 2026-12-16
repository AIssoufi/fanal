import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PUBLISHED_PACKAGES, REPOSITORY_ROOT } from './constants.ts';
import type { PackageManifest } from './types.ts';
import { readSingleViewResult } from './utils/npm.ts';
import { hasProvenance } from './utils/provenance.ts';

/**
 * Reads the version of each published package in its `package.json`: the one its last release
 * gave it, that a publication sends to npm.
 *
 * @returns The version of each package, by package name.
 * @throws {Error} When a `package.json` has no version.
 */
export function readPackageVersions(): Record<string, string> {
  return Object.fromEntries(
    PUBLISHED_PACKAGES.map((pkg) => {
      const manifestPath = join(REPOSITORY_ROOT, pkg.folder, 'package.json');
      const { version } = JSON.parse(readFileSync(manifestPath, 'utf8')) as PackageManifest;
      if (version === undefined) {
        throw new Error(`${pkg.folder}/package.json has no version.`);
      }
      return [pkg.name, version];
    }),
  );
}

/**
 * Lists the published versions that lack a provenance attestation on the registry.
 *
 * @param versions - Version of each package, by package name.
 * @returns One sentence per version without provenance; empty when every one has it.
 * @throws {Error} When npm cannot read a version from the registry.
 */
export function findVersionsWithoutProvenance(versions: Record<string, string>): string[] {
  return Object.entries(versions)
    .filter(([name, version]) => {
      const output = execFileSync('npm', ['view', `${name}@${version}`, 'dist', '--json'], {
        encoding: 'utf8',
      }).trim();
      // npm prints nothing for a version that the registry does not know.
      const dist = output === '' ? undefined : readSingleViewResult(JSON.parse(output));
      return !hasProvenance(dist);
    })
    .map(([name, version]) => `${name}@${version} has no provenance attestation on npm.`);
}
