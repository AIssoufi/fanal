import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vite';

import packageJson from './package.json' with { type: 'json' };

/** Packages that the published build imports instead of bundling: its dependencies. */
const EXTERNAL_PACKAGES = Object.keys(packageJson.dependencies);

/**
 * Tells whether an import stays an import in the published build: a dependency or one of its
 * files, such as `@fontsource/inter/400.css`.
 *
 * @param id - The imported module, as written in the source.
 * @returns `true` when the module belongs to a dependency.
 */
const isExternal = (id: string): boolean =>
  EXTERNAL_PACKAGES.some((name) => id === name || id.startsWith(`${name}/`));

/**
 * Library build of `@fanal/tokens`, the one published on npm: plain JavaScript and one CSS file,
 * so that an app needs no vanilla-extract compiler to use the theme. The types come from
 * `tsconfig.package.json`.
 */
export default defineConfig({
  plugins: [vanillaExtractPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: {
        index: 'src/index.ts',
        fonts: 'src/fonts.ts',
        values: 'src/generated/tokens.ts',
      },
      formats: ['es'],
      cssFileName: 'theme',
    },
    rolldownOptions: {
      external: isExternal,
    },
  },
});
