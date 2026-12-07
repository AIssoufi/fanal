import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineMain } from '@storybook/react-vite/node';

import { DOCS_ENTRY_NAME, MANAGER_FONT_FILES, STORY_ORDER } from './constants';
import { copyFiles } from './utils/copyFiles';

/** Folder of this file. */
const CONFIG_DIR = dirname(fileURLToPath(import.meta.url));

/** Icons, logo and preview image of the links, from the design (docs/maquettes/storybook.md). */
const BRAND_ASSETS_DIR = join(CONFIG_DIR, '../../../docs/design-system/assets/storybook');

/** Font files of Inter, which `@fanal/tokens` brings from Fontsource, as the app loads them. */
const INTER_FILES_DIR = join(
  dirname(
    createRequire(fileURLToPath(import.meta.resolve('@fanal/tokens/fonts'))).resolve(
      '@fontsource/inter/package.json',
    ),
  ),
  'files',
);

/** Folder, ignored by git, of the font files that the interface loads. */
const MANAGER_FONTS_DIR = join(CONFIG_DIR, '../node_modules/.cache/storybook-manager-fonts');

// `staticDirs` serves whole folders: the three files of the interface get one of their own.
copyFiles({ from: INTER_FILES_DIR, to: MANAGER_FONTS_DIR, files: MANAGER_FONT_FILES });

/**
 * Storybook of the UI kit. It reuses vite.config.ts, so vanilla-extract styles compile. The
 * sidebar follows the order of docs/maquettes/storybook.md.
 */
export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  // Name of the page of each component in the sidebar, above its stories (SbButtonDocs mockup).
  docs: { defaultName: DOCS_ENTRY_NAME },
  // Date of the foot of the Accueil page (src/docs/pages/WelcomePage/sources.ts).
  env: (config) => ({ ...config, STORYBOOK_BUILD_TIME: new Date().toISOString() }),
  storySorts: [{ order: STORY_ORDER }],
  staticDirs: [
    { from: BRAND_ASSETS_DIR, to: '/' },
    { from: MANAGER_FONTS_DIR, to: '/fonts/inter' },
  ],
});
