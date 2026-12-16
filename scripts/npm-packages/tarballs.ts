import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import { PUBLISHED_PACKAGES, REPOSITORY_ROOT, TARBALL_ROOT } from './constants.ts';
import { reportProblems, run } from './steps.ts';
import type { PackageManifest, PublishedPackage } from './types.ts';
import { findTarballProblems } from './utils/tarball.ts';

/** Parameters of {@link packPackage}. */
interface PackPackageParams {
  /** The package to pack. */
  pkg: PublishedPackage;
  /** Empty folder that receives its tarball. */
  destination: string;
}

/**
 * Packs a package with pnpm, as its publication will: `prepack` builds it, the `publishConfig`
 * fields replace the ones of development and `workspace:` ranges become versions.
 *
 * @returns The path of the tarball.
 */
function packPackage({ pkg, destination }: PackPackageParams): string {
  mkdirSync(destination, { recursive: true });
  run({
    command: 'pnpm',
    args: ['pack', '--pack-destination', destination],
    cwd: join(REPOSITORY_ROOT, pkg.folder),
  });

  const [tarball] = readdirSync(destination).filter((file) => file.endsWith('.tgz'));
  if (tarball === undefined) {
    throw new Error(`pnpm pack wrote no tarball for ${pkg.name}.`);
  }
  return join(destination, tarball);
}

/**
 * Reads the `package.json` of a tarball, as npm will receive it.
 *
 * @param tarball - Path of the `.tgz` file.
 * @returns Its manifest; every field may be missing.
 */
export function readTarballManifest(tarball: string): PackageManifest {
  const manifestText = execFileSync('tar', ['-xzOf', tarball, `${TARBALL_ROOT}package.json`], {
    encoding: 'utf8',
  });
  return JSON.parse(manifestText) as PackageManifest;
}

/**
 * Lists the problems of a tarball: its files and its `package.json`.
 *
 * @param tarball - Path of the `.tgz` file.
 * @returns One sentence per problem; empty when it can be published.
 */
function checkTarball(tarball: string): string[] {
  const files = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => line !== '');

  return findTarballProblems({ files, manifest: readTarballManifest(tarball) });
}

/**
 * Packs every published package into the work folder and checks each tarball.
 *
 * @param workFolder - Temporary folder of the check.
 * @returns The tarball of each package, by package name.
 * @throws {Error} When a tarball cannot be published as it is.
 */
export function packAndCheckTarballs(workFolder: string): Record<string, string> {
  const tarballs: Record<string, string> = {};
  for (const pkg of PUBLISHED_PACKAGES) {
    tarballs[pkg.name] = packPackage({
      pkg,
      destination: join(workFolder, 'tarballs', pkg.folder),
    });
  }

  reportProblems(
    Object.fromEntries(
      Object.entries(tarballs).map(([name, tarball]) => [name, checkTarball(tarball)]),
    ),
  );
  return tarballs;
}

/** Parameters of {@link keepTarballs}. */
interface KeepTarballsParams {
  /** Tarball of each package, by package name. */
  tarballs: Record<string, string>;
  /** Folder that receives them; it must be empty or missing. */
  folder: string;
}

/**
 * Copies the checked tarballs into a folder, for their publication.
 *
 * @throws {Error} When the folder already holds files, which a publication would mix up.
 */
export function keepTarballs({ tarballs, folder }: KeepTarballsParams): void {
  mkdirSync(folder, { recursive: true });
  const hasFiles = readdirSync(folder).length > 0;
  if (hasFiles) {
    throw new Error(`${folder} must be empty to receive the tarballs.`);
  }
  for (const tarball of Object.values(tarballs)) {
    copyFileSync(tarball, join(folder, basename(tarball)));
  }
  console.log(`\nTarballs kept in ${folder}.`);
}
