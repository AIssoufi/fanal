import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  CONSUMER_ASSETS_FOLDER,
  CONSUMER_ENTRY,
  CONSUMER_HTML,
  CONSUMER_TOOLS,
  CONSUMER_TSCONFIG,
  FONT_FILE_EXTENSION,
  UI_MANIFEST_PATH,
} from './constants.ts';
import { findUndefinedCssVariables } from './utils/cssVariables.ts';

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
  /**
   * What npm installs for each published package, by package name: `file:<tarball>`, or a
   * version of the registry.
   */
  dependencies: Record<string, string>;
}

/**
 * Writes the app of the check: a Vite project that depends on the published packages. The
 * `overrides` field makes `@fanal/ui` use the very `@fanal/tokens` of the app too: the packed
 * one, or the version under check.
 */
export function writeConsumer({ folder, dependencies }: WriteConsumerParams): void {
  const overrides = Object.fromEntries(Object.keys(dependencies).map((name) => [name, `$${name}`]));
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
export async function checkConsumerBuild(folder: string): Promise<string[]> {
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
