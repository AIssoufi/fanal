import { fileURLToPath } from 'node:url';

import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import packageJson from './package.json' with { type: 'json' };

/** Packages that the published build imports instead of bundling: dependencies and peers. */
const EXTERNAL_PACKAGES = [
  ...Object.keys(packageJson.dependencies),
  ...Object.keys(packageJson.peerDependencies),
];

/**
 * Entry points of `@fanal/tokens` read from its published build, `packages/tokens/dist`, rather
 * than from its sources: compiled here, the theme contract would get other CSS variable names
 * than in the published `@fanal/tokens`, and its themes would be copied into the CSS of the kit.
 */
const TOKENS_BUILD_ALIASES = [
  {
    find: /^@fanal\/tokens$/,
    replacement: fileURLToPath(new URL('../tokens/dist/index.js', import.meta.url)),
  },
  {
    find: /^@fanal\/tokens\/values$/,
    replacement: fileURLToPath(new URL('../tokens/dist/values.js', import.meta.url)),
  },
];

/**
 * Tells whether an import stays an import in the published build: a dependency, a peer or one
 * of their files, such as `react/jsx-runtime`.
 *
 * @param id - The imported module, as written in the source.
 * @returns `true` when the module belongs to a dependency or a peer.
 */
const isExternal = (id: string): boolean =>
  EXTERNAL_PACKAGES.some((name) => id === name || id.startsWith(`${name}/`));

/**
 * Library build of `@fanal/ui`, the one published on npm: plain JavaScript and CSS files, so that
 * an app needs no vanilla-extract compiler to use the components. Storybook and Vitest read
 * `vite.config.ts` instead; the types come from `tsconfig.package.json`.
 */
export default defineConfig({
  plugins: [react(), vanillaExtractPlugin()],
  resolve: {
    alias: TOKENS_BUILD_ALIASES,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: true,
    lib: {
      entry: {
        index: 'src/index.ts',
        styles: 'src/styles/index.ts',
        global: 'src/styles/global.css.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: {
      external: isExternal,
    },
  },
});
