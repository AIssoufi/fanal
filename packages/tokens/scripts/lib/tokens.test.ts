import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { GENERATED_HEADER, GENERATED_MODULE_URL, TOKENS_SOURCE_URL } from './constants.ts';
import { buildThemeValues, renderTokensModule } from './tokens.ts';

/** Shape of the parts of tokens.json the tests change. */
interface TokensJson {
  color: { themes: { id: string }[]; tokens: { name: string; value: Record<string, string> }[] };
  type: { families: Record<string, string>; groups: { family: string }[] };
  spacing: { tokens: { name: string; value: string }[] };
}

const tokensJsonText = readFileSync(TOKENS_SOURCE_URL, 'utf8');

/** Returns a fresh copy of the real tokens.json, safe to mutate in a test. */
function readTokensJson(): TokensJson {
  return JSON.parse(tokensJsonText) as TokensJson;
}

/** Lists every key path of an object, such as `color.ground` or `text.body.fontSize`. */
function keyPaths(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null
      ? keyPaths(child as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('buildThemeValues', () => {
  const values = buildThemeValues(readTokensJson());

  it('reads the color of each theme', () => {
    expect(values.light.color.ground).toBe('#F4F5F3');
    expect(values.dark.color.ground).toBe('#101215');
    expect(values.light.color.surfaceMuted).toBe('#FAFAF8');
    expect(values.dark.color.onAccentTint).toBe('#9FE0D5');
  });

  it('reads the shadow of each theme, without the prefix', () => {
    expect(values.light.shadow.raised).toBe('0 1px 2px rgba(21,24,28,0.14)');
    expect(values.dark.shadow.dialog).toBe('0 24px 60px rgba(0,0,0,0.6)');
  });

  it('reads the durations and the curve of the movements, the same in both themes', () => {
    expect(values.light.motion).toEqual({
      fast: '120ms',
      base: '180ms',
      ease: 'cubic-bezier(0.2, 0, 0, 1)',
    });
    expect(values.dark.motion).toEqual(values.light.motion);
  });

  it('gives each typography style its font stack, weight and letter spacing', () => {
    expect(values.light.text.displayXl).toEqual({
      fontFamily: '"Space Grotesk", system-ui, sans-serif',
      fontSize: '32px',
      lineHeight: '38px',
      fontWeight: '600',
      letterSpacing: '-0.01em',
    });
    expect(values.light.text.body).toEqual({
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '14px',
      lineHeight: '21px',
      fontWeight: '400',
      letterSpacing: 'normal',
    });
  });

  it('keys spacing, radius and sizes without their prefix', () => {
    expect(values.light.space['1']).toBe('4px');
    expect(values.light.space['10']).toBe('40px');
    expect(values.light.radius['2xl']).toBe('18px');
    expect(values.light.radius.full).toBe('999px');
    expect(values.light.size.controlLg).toBe('44px');
    expect(values.light.size.sidebarWidth).toBe('248px');
  });

  it('gives the light and dark themes the same keys', () => {
    expect(keyPaths(values.dark)).toEqual(keyPaths(values.light));
  });

  it('keeps every token of tokens.json', () => {
    const json = readTokensJson();

    expect(Object.keys(values.light.color)).toHaveLength(json.color.tokens.length);
    expect(Object.keys(values.light.space)).toHaveLength(json.spacing.tokens.length);
  });

  it('rejects a color without a value for the dark theme', () => {
    const json = readTokensJson();
    delete json.color.tokens[0]?.value.dark;

    expect(() => buildThemeValues(json)).toThrow(
      /Invalid design tokens:[\s\S]*color\.tokens\[0\]\.value\.dark/,
    );
  });

  it('rejects a source that does not declare the dark theme', () => {
    const json = readTokensJson();
    json.color.themes = [{ id: 'light' }];

    expect(() => buildThemeValues(json)).toThrow('theme "dark" is not declared');
  });

  it('rejects two tokens with the same key', () => {
    const json = readTokensJson();
    json.spacing.tokens.push({ name: 'space-1', value: '6px' });

    expect(() => buildThemeValues(json)).toThrow('Duplicate spacing token "1".');
  });

  it('rejects a typography group with an unknown font family', () => {
    const json = readTokensJson();
    const [firstGroup] = json.type.groups;
    if (firstGroup) firstGroup.family = 'mono';

    expect(() => buildThemeValues(json)).toThrow('unknown font family "mono"');
  });

  it('rejects a spacing token without the space- prefix', () => {
    const json = readTokensJson();
    json.spacing.tokens.push({ name: 'gap-1', value: '6px' });

    expect(() => buildThemeValues(json)).toThrow('Token "gap-1" should start with "space-".');
  });

  it('rejects an empty value and an empty list', () => {
    const emptyValue = readTokensJson();
    emptyValue.spacing.tokens[0] = { name: 'space-1', value: '' };
    const emptyList = readTokensJson();
    emptyList.color.tokens = [];

    expect(() => buildThemeValues(emptyValue)).toThrow('Invalid design tokens');
    expect(() => buildThemeValues(emptyList)).toThrow('Invalid design tokens');
  });

  it.each([null, undefined, 'tokens', 42, [], {}])('rejects %j as a source', (source) => {
    expect(() => buildThemeValues(source)).toThrow('Invalid design tokens');
  });
});

describe('renderTokensModule', () => {
  const values = buildThemeValues(readTokensJson());
  const moduleSource = renderTokensModule(values);

  it('starts with the generated header and ends with a newline', () => {
    expect(moduleSource.startsWith(`${GENERATED_HEADER}\n\n`)).toBe(true);
    expect(moduleSource.endsWith(' as const;\n')).toBe(true);
  });

  it('exports the values as a constant', () => {
    const json = moduleSource.slice(moduleSource.indexOf('= ') + 2).replace(/ as const;\n$/, '');

    expect(JSON.parse(json)).toEqual(values);
  });
});

describe('generated module', () => {
  it('is up to date with tokens.json (run `pnpm --filter @fanal/tokens generate`)', () => {
    const committed = readFileSync(GENERATED_MODULE_URL, 'utf8');

    expect(committed).toBe(renderTokensModule(buildThemeValues(readTokensJson())));
  });
});
