import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Workspaces that run in the browser and use React. */
const REACT_FILES = ['apps/web/**/*.{ts,tsx}', 'packages/ui/**/*.{ts,tsx}'];

/** vanilla-extract styles, whose colors all come from the theme. */
const STYLE_FILES = ['apps/web/**/*.css.ts', 'packages/ui/**/*.css.ts'];

/**
 * A literal color anywhere in a CSS value: 3 to 8 hexadecimal digits, except the anchor of a
 * `url(#id)`, or a color function. `color-mix()` is not one of them: it may mix tokens.
 */
const HARDCODED_COLOR = String.raw`(?<!url\([^)]*)#[0-9a-f]{3,8}(?![\w-])|(?<![\w-])(?:rgba?|hsla?|hwb|(?:ok)?lab|(?:ok)?lch|color)\(`;

const HARDCODED_COLOR_MESSAGE =
  'Do not hard-code a color in a style: use a token of `vars.color` (@fanal/tokens).';

/** Texts of the app, of its mocks and of Storybook, which the user reads. */
const TEXT_FILES = ['apps/web/src/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'];

/** Tests, whose names and Testing Library queries may use ordinary spaces. */
const TEST_FILES = ['**/*.test.{ts,tsx}', '**/test/**'];

/**
 * An ordinary space where French typography wants a no-break one: after «, before », and before
 * `:`, `;`, `!` or `?`, unless they start something else, such as `:hover` or `!=`.
 */
const BREAKING_FRENCH_SPACE = String.raw`« | »| [:;!?](?![\w=:.])`;

const BREAKING_FRENCH_SPACE_MESSAGE =
  'Write a no-break space (\\u00a0) before « : ; ! ? » and inside the quotes « » of a text.';

export default defineConfig(
  globalIgnores([
    '**/dist',
    '**/coverage',
    '**/storybook-static',
    '**/playwright-report',
    '**/test-results',
    'apps/api',
    'docs',
    // Generated from apps/api/openapi.json by `pnpm api:types`.
    'apps/web/src/api/schema.d.ts',
  ]),
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: REACT_FILES,
    extends: [reactHooks.configs.flat['recommended-latest'], reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: {
      // A route sends the user elsewhere by throwing what `redirect()` of TanStack Router
      // returns, a response rather than an error; anything else thrown must still be an error.
      '@typescript-eslint/only-throw-error': [
        'error',
        { allow: [{ from: 'package', package: '@tanstack/router-core', name: 'Redirect' }] },
      ],
    },
  },
  {
    files: TEXT_FILES,
    ignores: [...STYLE_FILES, ...TEST_FILES],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...['Literal[value', 'TemplateElement[value.cooked', 'JSXText[value'].map((node) => ({
          selector: `${node}=/${BREAKING_FRENCH_SPACE}/]`,
          message: BREAKING_FRENCH_SPACE_MESSAGE,
        })),
      ],
    },
  },
  {
    files: STYLE_FILES,
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=/${HARDCODED_COLOR}/i]`, message: HARDCODED_COLOR_MESSAGE },
        {
          selector: `TemplateElement[value.cooked=/${HARDCODED_COLOR}/i]`,
          message: HARDCODED_COLOR_MESSAGE,
        },
      ],
    },
  },
  prettier,
);
