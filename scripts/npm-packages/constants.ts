import { join, resolve } from 'node:path';

import type { PackageManifest, PublishedPackage, SendingAction } from './types.ts';

/** Root of the repository, two folders above the scripts. */
export const REPOSITORY_ROOT = resolve(import.meta.dirname, '../..');

/** Manifest of `@fanal/ui`, whose development ranges the app of the check installs. */
export const UI_MANIFEST_PATH = join(REPOSITORY_ROOT, 'packages/ui/package.json');

/**
 * Packages of the monorepo published on npm, in the order of their builds and publications: the
 * build of `@fanal/ui` reads the one of `@fanal/tokens` (`packages/ui/vite.package.config.ts`),
 * and the published `@fanal/ui` depends on the published `@fanal/tokens`.
 */
export const PUBLISHED_PACKAGES: readonly PublishedPackage[] = [
  { name: '@fanal/tokens', folder: 'packages/tokens', component: 'tokens' },
  { name: '@fanal/ui', folder: 'packages/ui', component: 'ui' },
];

/** Option of `pnpm packages:check` that installs the published versions from the registry. */
export const REGISTRY_OPTION = 'registry';

/** Option of `pnpm packages:check` that keeps the checked tarballs in the folder it names. */
export const TARBALLS_OPTION = 'tarballs';

/**
 * Longest wait for the registry to show the published versions, all packages together, in
 * milliseconds. npm processes a version for a few minutes once it accepted it (4 for 0.3.0),
 * then a cached answer without it can be served for 5 more. It must fit in the
 * `timeout-minutes` of the npm job of `.github/workflows/release-please.yml`.
 */
export const REGISTRY_WAIT_LIMIT_MS = 15 * 60_000;

/** Wait between two looks at the registry, in milliseconds. */
export const REGISTRY_WAIT_INTERVAL_MS = 20_000;

/** Longest wait for one answer of the registry, in milliseconds. */
export const REGISTRY_REQUEST_TIMEOUT_MS = 30_000;

/**
 * Start of the predicate type of a provenance attestation that npm stores with a version
 * published from the CI, in `dist.attestations.provenance.predicateType`.
 */
export const PROVENANCE_PREDICATE_PREFIX = 'https://slsa.dev/provenance/';

/** The npm registry, where the packages are published. */
export const NPM_REGISTRY_URL = 'https://registry.npmjs.org/';

/** HTTP status of the registry for a package it does not know. */
export const REGISTRY_NOT_FOUND_STATUS = 404;

/** HTTP status of the registry for a client that sends too many requests. */
export const REGISTRY_TOO_MANY_REQUESTS_STATUS = 429;

/** First HTTP status of the failures of the registry itself. */
export const REGISTRY_SERVER_ERROR_STATUS = 500;

/**
 * `Accept` header of the short metadata of a package, the one `npm install` reads. The registry
 * caches one answer per header, so it is the very one npm sends.
 */
export const INSTALL_METADATA_ACCEPT =
  'application/vnd.npm.install-v1+json; q=1.0, application/json; q=0.8, */*';

/** `Accept` header of the full metadata of a package, the one `npm view` reads. */
export const FULL_METADATA_ACCEPT = 'application/json';

/**
 * Version that npm publishes in place of a new package while its first version waits for the
 * approval of a maintainer (`npm stage publish`): it is no release of the package.
 */
export const STAGE_PLACEHOLDER_VERSION = '0.0.0-stage';

/** Major, minor and patch numbers at the start of a version, such as `12.2.3`. */
export const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)/;

/** Oldest version of the npm CLI that has `npm stage publish`, as `[major, minor]`. */
export const MIN_STAGE_NPM_VERSION: readonly [major: number, minor: number] = [11, 15];

/**
 * Options of every publication: a provenance attestation signed from the CI, and a public
 * package, which a scoped package is not by default.
 */
export const PUBLISH_FLAGS: readonly string[] = ['--provenance', '--access', 'public'];

/**
 * Why npm refuses to send a version, by action. The job authenticates only through the trusted
 * publishing of npm (OIDC), with no token, so a refusal comes from the trusted publisher.
 */
export const REFUSAL_REASONS: Readonly<Record<SendingAction, string>> = {
  stage:
    'npm only trusts a workflow for a package that already exists, so the job cannot ' +
    'publish the first version of a new package. See docs/ci.md, "First publication".',
  publish:
    'Either an earlier run already sent this version and npm still processes it: once ' +
    'npm view shows it, run the job again. Or the trusted publisher of the package is ' +
    'missing, or expired since no publication used it within 2 days of its creation. ' +
    'See docs/ci.md, "Next releases".',
};

/** End of the ref of an annotated tag peeled to its commit, in the output of `git ls-remote`. */
export const PEELED_TAG_SUFFIX = '^{}';

/**
 * Output of the publication step of the workflow: `true` when every package is public on npm at
 * the version of its tarball, so the workflow can check them from the registry.
 */
export const PUBLIC_OUTPUT_NAME = 'public';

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
