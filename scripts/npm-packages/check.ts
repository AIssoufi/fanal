/**
 * Checks that `@fanal/tokens` and `@fanal/ui` work once published: packs each one as npm would
 * receive it, checks the contents of the tarballs, then installs them with npm in a new app
 * outside the monorepo, which type-checks against their declarations and builds with Vite. The
 * CSS of that build must declare every variable its components read.
 *
 * Run it with `pnpm packages:check`. It needs the npm registry, for React, TypeScript and Vite.
 * The app stays in a temporary folder when a step fails, for a look at it.
 *
 * - `--tarballs <folder>` keeps the checked tarballs in that empty folder, for their publication
 *   (`pnpm packages:publish`).
 * - `--registry` checks a publication instead: the app installs from npm the versions that the
 *   `package.json` of the packages give, then npm verifies their signatures and each one must
 *   carry a provenance attestation.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { REGISTRY_INSTALL_ATTEMPTS, REGISTRY_RETRY_DELAY_MS } from './constants.ts';
import { checkConsumerBuild, writeConsumer } from './consumer.ts';
import { findVersionsWithoutProvenance, readPackageVersions } from './registry.ts';
import { reportProblems, run } from './steps.ts';
import { keepTarballs, packAndCheckTarballs } from './tarballs.ts';
import { readCheckOptions } from './utils/options.ts';
import { runWithRetries } from './utils/retry.ts';

const workFolder = mkdtempSync(join(tmpdir(), 'fanal-packages-'));
const consumerFolder = join(workFolder, 'app');

try {
  const options = readCheckOptions(process.argv.slice(2));
  const isRegistryCheck = options.source === 'registry';
  const versions = isRegistryCheck ? readPackageVersions() : {};
  const tarballs = isRegistryCheck ? {} : packAndCheckTarballs(workFolder);
  const dependencies = isRegistryCheck
    ? versions
    : Object.fromEntries(
        Object.entries(tarballs).map(([name, tarball]) => [name, `file:${tarball}`]),
      );

  writeConsumer({ folder: consumerFolder, dependencies });
  // A version published a moment ago can take a few seconds to reach every server of npm.
  await runWithRetries({
    attempts: isRegistryCheck ? REGISTRY_INSTALL_ATTEMPTS : 1,
    delayMs: REGISTRY_RETRY_DELAY_MS,
    action: () => {
      run({ command: 'npm', args: ['install', '--no-audit', '--no-fund'], cwd: consumerFolder });
    },
    onRetry: (attempt) => {
      console.log(`\nInstall ${String(attempt)} failed; trying again shortly.`);
    },
  });
  if (isRegistryCheck) {
    run({ command: 'npm', args: ['audit', 'signatures'], cwd: consumerFolder });
    reportProblems({ Provenance: findVersionsWithoutProvenance(versions) });
  }
  run({ command: 'npx', args: ['--no-install', 'tsc', '--noEmit'], cwd: consumerFolder });
  run({ command: 'npx', args: ['--no-install', 'vite', 'build'], cwd: consumerFolder });
  reportProblems({ 'Build of the app': await checkConsumerBuild(consumerFolder) });

  if (options.tarballsFolder !== undefined) {
    keepTarballs({ tarballs, folder: resolve(options.tarballsFolder) });
  }
  rmSync(workFolder, { recursive: true, force: true });

  const checkedVersions = Object.entries(versions).map(([name, version]) => `${name}@${version}`);
  console.log(
    isRegistryCheck
      ? `\n${checkedVersions.join(' and ')} install from npm with their provenance, ` +
          'type-check and build.'
      : '\nThe packages install, type-check and build in an app outside the monorepo.',
  );
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  console.error(`Files of the check kept in ${workFolder}`);
  process.exitCode = 1;
}
