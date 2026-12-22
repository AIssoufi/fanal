import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/** Root of the repository, which holds `eslint.config.js`. */
const REPOSITORY_ROOT = fileURLToPath(new URL('../..', import.meta.url));

const RULE_ID = 'no-restricted-syntax';

const UI_STYLE_FILE = 'packages/ui/src/components/Sample/Sample.css.ts';
const WEB_STYLE_FILE = 'apps/web/src/features/sample/Sample.css.ts';

/** Time ESLint gets to load its configuration and plugins, which is slow on a busy machine. */
const ESLINT_START_TIMEOUT_MS = 30_000;

/**
 * ESLint with the configuration of the repository, limited to the rule under test. The typed
 * rules are left out, so the snippets need no file on the disk nor any type information.
 */
const eslint = new ESLint({
  cwd: REPOSITORY_ROOT,
  ruleFilter: ({ ruleId }) => ruleId === RULE_ID,
  overrideConfig: { languageOptions: { parserOptions: { projectService: false } } },
});

/** Lints a source as if it were the given file, and returns the messages of the rule. */
async function lintSource({
  source,
  filePath = UI_STYLE_FILE,
}: {
  source: string;
  filePath?: string;
}): Promise<string[]> {
  const results = await eslint.lintText(source, { filePath });
  const messages = results.flatMap((result) => result.messages);
  const unexpected = messages.filter(({ ruleId }) => ruleId !== RULE_ID);

  // A parse error or an ignored file would otherwise look like a refused or an allowed color.
  expect(unexpected).toEqual([]);

  return messages.map(({ message }) => message);
}

/** Source of a style whose value is the given expression. */
function styleOf(expression: string): string {
  return `export const sample = style({ background: ${expression} });\n`;
}

const COLOR_NOTATIONS = [
  '#fff',
  '#fffc',
  '#15181C',
  '#15181C80',
  'rgb(21 24 28)',
  'rgba(21, 24, 28, 0.5)',
  'hsl(214 14% 10%)',
  'hsla(214, 14%, 10%, 0.5)',
  'hwb(214 8% 89%)',
  'lab(8% 0 -3)',
  'lch(8% 3 260)',
  'oklab(0.2 0 -0.01)',
  'oklch(0.2 0.01 260)',
  'color(display-p3 0.1 0.1 0.1)',
  'RGB(21 24 28)',
];

describe('hard-coded colors in the styles', () => {
  // The first lint loads the configuration: done here, no test pays for it within its own timeout.
  beforeAll(async () => {
    await lintSource({ source: styleOf('vars.color.ink') });
  }, ESLINT_START_TIMEOUT_MS);

  describe.each(COLOR_NOTATIONS)('%s', (color) => {
    it.each([
      ['a string', `'${color}'`],
      ['a template', `\`${color}\``],
      ['the middle of a string', `'0 1px 2px ${color}, 0 0 0 1px transparent'`],
      ['the middle of a template', `\`1px solid ${color} \${width}\``],
    ])('is refused in %s', async (_place, expression) => {
      expect(await lintSource({ source: styleOf(expression) })).toHaveLength(1);
    });
  });

  it.each([
    ['a gradient', "'linear-gradient(#fff, transparent)'"],
    ['a color-mix() string', "'color-mix(in srgb, #15181C 40%, transparent)'"],
    ['a color-mix() of a token', '`color-mix(in srgb, ${vars.color.ink} 40%, rgb(0 0 0))`'],
    ['the text before an expression', '`#fff ${stop}`'],
    ['the text after an expression', '`${width} solid #fff`'],
    ['a value that also holds a url()', "'url(#fade) #fff'"],
  ])('is refused in %s', async (_place, expression) => {
    expect(await lintSource({ source: styleOf(expression) })).toHaveLength(1);
  });

  it.each([UI_STYLE_FILE, WEB_STYLE_FILE])('is refused in %s', async (filePath) => {
    expect(await lintSource({ source: styleOf("'#fff'"), filePath })).toHaveLength(1);
  });

  it('says to take a token of vars.color', async () => {
    const [message] = await lintSource({ source: styleOf("'#fff'") });

    expect(message).toContain('vars.color');
  });

  it.each([
    ['transparent', "'transparent'"],
    ['currentColor', "'currentColor'"],
    ['inherit', "'inherit'"],
    ['a token', 'vars.color.ink'],
    ['a border made of a token', '`1px solid ${vars.color.line}`'],
    ['a color-mix() of tokens', '`color-mix(in srgb, ${vars.color.ink} 40%, transparent)`'],
    ['the anchor of a url()', "'url(#fade)'"],
    ['a name that ends like a color function', "'my-color(1)'"],
    ['a hash followed by too few digits', "'#ff'"],
    ['an id that is not hexadecimal', "'#root'"],
    ['an empty string', "''"],
    ['a number', '0'],
  ])('allows %s', async (_name, expression) => {
    expect(await lintSource({ source: styleOf(expression) })).toEqual([]);
  });

  it('allows a color named in a comment', async () => {
    const source = `/** Drawn as #15181C. */\n${styleOf('vars.color.ink')}// rgb(21 24 28)\n`;

    expect(await lintSource({ source })).toEqual([]);
  });

  it.each(['packages/ui/src/sample.ts', 'packages/tokens/src/sample.css.ts'])(
    'does not read %s, outside the styles',
    async (filePath) => {
      expect(await lintSource({ source: styleOf("'#fff'"), filePath })).toEqual([]);
    },
  );
});
