/**
 * Publishes on npm the released versions of `@fanal/tokens` then `@fanal/ui`, from the tarballs
 * that `pnpm packages:check --tarballs <folder>` checked. Run by the npm job of the Release
 * Please workflow: `pnpm packages:publish <folder>`.
 *
 * For each package, in order:
 * - a version that release-please has not tagged, or that npm already has, is skipped, so a
 *   workflow run again publishes only what is missing;
 * - only the code of the release commit is sent: the run stops when the checkout is another
 *   commit, such as a later one of `main`;
 * - the first version of a package is staged (`npm stage publish`): npm creates the package and
 *   the version waits for the approval of a maintainer with 2FA;
 * - a later version is published at once (`npm publish`).
 *
 * Both take a provenance attestation. npm authenticates only through the trusted publishing of
 * the package (OIDC), with no token: the one that staged the first versions served once, then
 * was revoked and deleted on 16 December 2026 (`docs/ci.md`, "npm packages"). Since npm only
 * trusts a workflow for a package that exists, the run cannot stage the first version of a new
 * package: npm refuses it, and the run says so. The first failure stops the run, so
 * `@fanal/ui` never goes without `@fanal/tokens`. In GitHub Actions, the step output `public`
 * says whether every package is now public at the version of its tarball.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  ABBREVIATED_METADATA_TYPE,
  PEELED_TAG_SUFFIX,
  PUBLIC_OUTPUT_NAME,
  PUBLISH_FLAGS,
  PUBLISHED_PACKAGES,
  REGISTRY_NOT_FOUND_STATUS,
  REPOSITORY_ROOT,
} from './constants.ts';
import { run } from './steps.ts';
import { readTarballManifest } from './tarballs.ts';
import type { PublicationAction, SendingAction } from './types.ts';
import {
  parseRegistryVersions,
  registryPackageUrl,
  supportsStagedPublishing,
} from './utils/npm.ts';
import { readPublishOptions } from './utils/options.ts';
import {
  areAllPublic,
  decidePublication,
  parseTagCommit,
  publicationRefusalMessage,
  releaseTag,
} from './utils/publication.ts';

/** A checked tarball and what its `package.json` says. */
interface Tarball {
  /** Path of the `.tgz` file. */
  path: string;
  /** Version of the package, such as `0.2.0`. */
  version: string;
}

/**
 * Finds the tarball of each published package in a folder.
 *
 * @param folder - Folder that `pnpm packages:check --tarballs` filled.
 * @returns The tarball of each package, by package name.
 * @throws {Error} When a package has no tarball, or several, or one without a version.
 */
function findTarballs(folder: string): Map<string, Tarball> {
  const tarballs = new Map<string, Tarball>();
  const paths = readdirSync(folder)
    .filter((file) => file.endsWith('.tgz'))
    .map((file) => join(folder, file));

  for (const path of paths) {
    const { name, version } = readTarballManifest(path);
    if (name === undefined || version === undefined) {
      throw new Error(`${path} has no name or no version.`);
    }
    if (tarballs.has(name)) {
      throw new Error(`${folder} holds several tarballs of ${name}.`);
    }
    tarballs.set(name, { path, version });
  }
  for (const pkg of PUBLISHED_PACKAGES) {
    if (!tarballs.has(pkg.name)) {
      throw new Error(`${folder} holds no tarball of ${pkg.name}.`);
    }
  }
  return tarballs;
}

/**
 * Reads a git command of the repository.
 *
 * @param args - Arguments of `git`.
 * @returns Its output.
 * @throws {Error} When git fails, such as without access to GitHub.
 */
function readGit(args: readonly string[]): string {
  return execFileSync('git', args, { cwd: REPOSITORY_ROOT, encoding: 'utf8' });
}

/**
 * Finds the commit of a release tag on GitHub, without fetching the tags.
 *
 * @param tag - Name of the tag, such as `ui-v0.2.0`.
 * @returns The SHA of its commit; `undefined` when the tag does not exist.
 */
function readReleaseCommit(tag: string): string | undefined {
  const tagRef = `refs/tags/${tag}`;
  const output = readGit([
    'ls-remote',
    '--tags',
    'origin',
    tagRef,
    `${tagRef}${PEELED_TAG_SUFFIX}`,
  ]);
  return parseTagCommit({ output, tag });
}

/**
 * Reads the versions of a package on the npm registry.
 *
 * @param name - Name of the package, such as `@fanal/ui`.
 * @returns Its versions; empty when npm does not know the package.
 * @throws {Error} When the registry answers with another error.
 */
async function fetchRegistryVersions(name: string): Promise<string[]> {
  const response = await fetch(registryPackageUrl(name), {
    headers: { accept: ABBREVIATED_METADATA_TYPE },
  });
  if (response.status === REGISTRY_NOT_FOUND_STATUS) {
    return [];
  }
  if (!response.ok) {
    throw new Error(`The npm registry answered ${String(response.status)} for ${name}.`);
  }
  return parseRegistryVersions(await response.json());
}

/** Parameters of {@link sendTarball}. */
interface SendTarballParams {
  /** `stage` or `publish`. */
  action: SendingAction;
  /** Name of the package, for the messages. */
  name: string;
  /** The tarball to send. */
  tarball: Tarball;
}

/**
 * Stages or publishes a tarball with npm, from its folder, outside the repository.
 *
 * @throws {Error} When npm refuses it, with the places to look at.
 */
function sendTarball({ action, name, tarball }: SendTarballParams): void {
  const npmArgs = action === 'stage' ? ['stage', 'publish'] : ['publish'];
  try {
    run({
      command: 'npm',
      args: [...npmArgs, tarball.path, ...PUBLISH_FLAGS],
      cwd: resolve(tarball.path, '..'),
    });
  } catch {
    throw new Error(publicationRefusalMessage({ action, name, version: tarball.version }));
  }
}

try {
  const { tarballsFolder } = readPublishOptions(process.argv.slice(2));
  const npmVersion = execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();
  if (!supportsStagedPublishing(npmVersion)) {
    throw new Error(`npm ${npmVersion} cannot stage a package: install npm 11.15.0 or later.`);
  }

  const tarballs = findTarballs(resolve(tarballsFolder));
  const checkoutCommit = readGit(['rev-parse', 'HEAD']).trim();
  const actions: PublicationAction[] = [];
  for (const pkg of PUBLISHED_PACKAGES) {
    const tarball = tarballs.get(pkg.name);
    if (tarball === undefined) {
      throw new Error(`No tarball of ${pkg.name}.`);
    }
    const tag = releaseTag({ component: pkg.component, version: tarball.version });
    const action = decidePublication({
      version: tarball.version,
      releaseCommit: readReleaseCommit(tag),
      checkoutCommit,
      registryVersions: await fetchRegistryVersions(pkg.name),
    });
    console.log(`\n${pkg.name}@${tarball.version} (tag ${tag}): ${action}`);
    if (action === 'refuse-other-commit') {
      throw new Error(
        `${pkg.name}@${tarball.version} was packed from ${checkoutCommit}, not from the ` +
          'commit of its release: run the workflow on the tag, ' +
          `gh workflow run release-please.yml --ref ${tag}.`,
      );
    }
    if (action === 'stage' || action === 'publish') {
      sendTarball({ action, name: pkg.name, tarball });
    }
    actions.push(action);
  }

  const isPublic = areAllPublic(actions);
  if (actions.includes('stage')) {
    console.log(
      '\nStaged versions wait for the approval of a maintainer with 2FA: Staged packages tab of ' +
        'npmjs.com, or npm stage list then npm stage approve <id>.',
    );
  }
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile !== undefined) {
    appendFileSync(outputFile, `${PUBLIC_OUTPUT_NAME}=${String(isPublic)}\n`);
  }
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
