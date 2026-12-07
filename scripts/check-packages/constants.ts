import type { PackageManifest, PublishedPackage } from './types.ts';

/**
 * Packages of the monorepo published on npm, in the order of their builds: the build of
 * `@fanal/ui` reads the one of `@fanal/tokens` (`packages/ui/vite.package.config.ts`).
 */
export const PUBLISHED_PACKAGES: readonly PublishedPackage[] = [
  { name: '@fanal/tokens', folder: 'packages/tokens' },
  { name: '@fanal/ui', folder: 'packages/ui' },
];

/** Folder that npm puts in front of every path of a tarball. */
export const TARBALL_ROOT = 'package/';

/** Folder of the build, the only one a published package holds. */
export const PUBLISHED_FOLDER = 'dist/';

/**
 * Files that each tarball holds at its root besides the build. pnpm copies the `LICENSE` of the
 * repository into the packages that have none.
 */
export const REQUIRED_ROOT_FILES: readonly string[] = ['package.json', 'LICENSE', 'README.md'];

/** Protocol of the dependencies between workspaces, which pnpm replaces with a range on pack. */
export const WORKSPACE_PROTOCOL = 'workspace:';

/** Fields of a manifest that list the packages to install with it. */
export const DEPENDENCY_FIELDS = [
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
] as const satisfies readonly (keyof PackageManifest)[];

/** A custom property read with `var()`; the first group is its name, such as `--ink`. */
export const USED_VARIABLE_PATTERN = /var\(\s*(--[\w-]+)/g;

/** A custom property declared in a rule; the first group is its name, such as `--ink`. */
export const DECLARED_VARIABLE_PATTERN = /(--[\w-]+)\s*:/g;

/**
 * Packages that the app of the check installs from npm, at the ranges that `@fanal/ui` is
 * developed with (its `devDependencies`): React, its types, TypeScript and Vite.
 */
export const CONSUMER_TOOLS: readonly string[] = [
  'react',
  'react-dom',
  '@types/react',
  '@types/react-dom',
  'typescript',
  'vite',
];

/** Extension of the font files that the app must bundle from `@fanal/tokens/fonts`. */
export const FONT_FILE_EXTENSION = '.woff2';

/** Folder where Vite writes the CSS and fonts of the app of the check. */
export const CONSUMER_ASSETS_FOLDER = 'dist/assets';

/**
 * TypeScript settings of the app of the check: strict, and checking the declarations of the
 * packages (`skipLibCheck: false`), with the module resolution of a bundler.
 */
export const CONSUMER_TSCONFIG = {
  compilerOptions: {
    target: 'ES2023',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'bundler',
    types: ['vite/client'],
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    verbatimModuleSyntax: true,
  },
  include: ['src'],
};

/** Page of the app of the check. */
export const CONSUMER_HTML = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <title>Fanal packages check</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`;

/**
 * Entry of the app of the check: it imports every entry point of the two packages, as their
 * readmes tell an app to, and renders a component of the kit. Plain `createElement` rather than
 * JSX, so the app needs no React plugin.
 */
export const CONSUMER_ENTRY = `import '@fanal/tokens/fonts';
import '@fanal/tokens/theme.css';
import '@fanal/ui/global.css';
import '@fanal/ui/components.css';

import { lightTheme, vars } from '@fanal/tokens';
import { themeValues } from '@fanal/tokens/values';
import { Button } from '@fanal/ui';
import { FOCUS_RING_WIDTH } from '@fanal/ui/styles';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

const root = document.getElementById('root');
if (root === null) {
  throw new Error('The page has no #root element.');
}

document.documentElement.classList.add(lightTheme);
root.style.setProperty('outline-width', FOCUS_RING_WIDTH);
root.style.setProperty('color', vars.color.ink);
root.dataset.accent = themeValues.light.color.accent;
createRoot(root).render(createElement(Button, { variant: 'primary' }, 'Publier'));
`;
