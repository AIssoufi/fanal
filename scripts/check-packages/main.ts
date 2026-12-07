/**
 * Checks that `@fanal/tokens` and `@fanal/ui` work once published: packs each one as npm would
 * receive it, checks the contents of the tarballs, then installs them with npm in a new app
 * outside the monorepo, which type-checks against their declarations and builds with Vite. The
 * CSS of that build must declare every variable its components read.
 *
 * Run it with `pnpm packages:check`. It needs the npm registry, for React, TypeScript and Vite.
 * The app stays in a temporary folder when a step fails, for a look at it.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  CONSUMER_ASSETS_FOLDER,
  CONSUMER_ENTRY,
  CONSUMER_HTML,
  CONSUMER_TOOLS,
  CONSUMER_TSCONFIG,
  FONT_FILE_EXTENSION,
  PUBLISHED_PACKAGES,
} from './constants.ts';
import type { PackageManifest, PublishedPackage } from './types.ts';
import { findUndefinedCssVariables } from './utils/cssVariables.ts';
import { findTarballProblems } from './utils/tarball.ts';

/** Root of the repository, two folders above this script. */
const REPOSITORY_ROOT = resolve(import.meta.dirname, '../..');

/** Manifest of `@fanal/ui`, whose development ranges the app of the check installs. */
const UI_MANIFEST_PATH = join(REPOSITORY_ROOT, 'packages/ui/package.json');

/** Parameters of {@link run}. */
interface RunParams {
  /** Command to start. */
  command: string;
  /** Its arguments. */
  args: readonly string[];
  /** Folder to start it in. */
  cwd: string;
}

/**
 * Starts a command, shows its output and waits for it.
 *
 * @throws {Error} When the command exits with an error.
 */
function run({ command, args, cwd }: RunParams): void {
  console.log(`\n$ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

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
 * Lists the problems of a tarball: its files and its `package.json`.
 *
 * @param tarball - Path of the `.tgz` file.
 * @returns One sentence per problem; empty when it can be published.
 */
function checkTarball(tarball: string): string[] {
  const files = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => line !== '');
  const manifestText = execFileSync('tar', ['-xzOf', tarball, 'package/package.json'], {
    encoding: 'utf8',
  });

  return findTarballProblems({ files, manifest: JSON.parse(manifestText) as PackageManifest });
}

/**
 * Reads the ranges of React, TypeScript and Vite that `@fanal/ui` is developed with.
 *
 * @returns The ranges by package name, for the `devDependencies` of the app of the check.
 * @throws {Error} When `@fanal/ui` no longer lists one of them.
 */
function readConsumerToolRanges(): Record<string, string> {
  const manifest = JSON.parse(readFileSync(UI_MANIFEST_PATH, 'utf8')) as {
    devDependencies?: Record<string, string>;
  };

  return Object.fromEntries(
    CONSUMER_TOOLS.map((name) => {
      const range = manifest.devDependencies?.[name];
      if (range === undefined) {
        throw new Error(`packages/ui/package.json no longer lists ${name} in its devDependencies.`);
      }
      return [name, range];
    }),
  );
}

/** Parameters of {@link writeConsumer}. */
interface WriteConsumerParams {
  /** Empty folder of the app. */
  folder: string;
  /** Tarball of each published package, by package name. */
  tarballs: Record<string, string>;
}

/**
 * Writes the app of the check: a Vite project that depends on the tarballs. The `overrides`
 * field makes `@fanal/ui` use the packed `@fanal/tokens` too, never one from the registry.
 */
function writeConsumer({ folder, tarballs }: WriteConsumerParams): void {
  const dependencies = Object.fromEntries(
    Object.entries(tarballs).map(([name, tarball]) => [name, `file:${tarball}`]),
  );
  const overrides = Object.fromEntries(Object.keys(tarballs).map((name) => [name, `$${name}`]));
  const manifest = {
    name: 'fanal-packages-check',
    private: true,
    type: 'module',
    dependencies,
    devDependencies: readConsumerToolRanges(),
    overrides,
  };

  mkdirSync(join(folder, 'src'), { recursive: true });
  writeFileSync(join(folder, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(folder, 'tsconfig.json'), `${JSON.stringify(CONSUMER_TSCONFIG, null, 2)}\n`);
  writeFileSync(join(folder, 'index.html'), CONSUMER_HTML);
  writeFileSync(join(folder, 'src/main.ts'), CONSUMER_ENTRY);
}

/**
 * Lists the problems of the build of the app: variables its CSS reads without declaring, a
 * missing light theme and missing fonts.
 *
 * @param folder - Folder of the app, once built.
 * @returns One sentence per problem; empty when the build is complete.
 */
async function checkConsumerBuild(folder: string): Promise<string[]> {
  const assetsFolder = join(folder, CONSUMER_ASSETS_FOLDER);
  const assets = readdirSync(assetsFolder);
  const css = assets
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(join(assetsFolder, file), 'utf8'))
    .join('\n');
  const problems: string[] = [];

  for (const name of findUndefinedCssVariables(css)) {
    problems.push(`The CSS of the app reads ${name} but never declares it.`);
  }

  const tokensEntry = join(folder, 'node_modules/@fanal/tokens/dist/index.js');
  const { lightTheme } = (await import(pathToFileURL(tokensEntry).href)) as { lightTheme: string };
  if (!css.includes(`.${lightTheme}`)) {
    problems.push(`The CSS of the app lacks the light theme class, ${lightTheme}.`);
  }

  const hasFonts = assets.some((file) => file.endsWith(FONT_FILE_EXTENSION));
  if (!hasFonts) {
    problems.push(`The app bundled no ${FONT_FILE_EXTENSION} font from @fanal/tokens/fonts.`);
  }

  return problems;
}

/**
 * Prints the problems of a step and ends the check when there are some.
 *
 * @param problems - Problems found, by subject (a tarball, the app).
 */
function reportProblems(problems: Record<string, readonly string[]>): void {
  const failing = Object.entries(problems).filter(([, list]) => list.length > 0);
  if (failing.length === 0) {
    return;
  }

  for (const [subject, list] of failing) {
    console.error(`\n${subject}:`);
    for (const problem of list) {
      console.error(`  - ${problem}`);
    }
  }
  throw new Error('The packages cannot be published as they are.');
}

const workFolder = mkdtempSync(join(tmpdir(), 'fanal-packages-'));
const consumerFolder = join(workFolder, 'app');

try {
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

  writeConsumer({ folder: consumerFolder, tarballs });
  run({ command: 'npm', args: ['install', '--no-audit', '--no-fund'], cwd: consumerFolder });
  run({ command: 'npx', args: ['--no-install', 'tsc', '--noEmit'], cwd: consumerFolder });
  run({ command: 'npx', args: ['--no-install', 'vite', 'build'], cwd: consumerFolder });
  reportProblems({ 'Build of the app': await checkConsumerBuild(consumerFolder) });

  rmSync(workFolder, { recursive: true, force: true });
  console.log('\nThe packages install, type-check and build in an app outside the monorepo.');
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  console.error(`Files of the check kept in ${workFolder}`);
  process.exitCode = 1;
}
