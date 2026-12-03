import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { describe, expect, it } from 'vitest';

import { themeValues } from './generated/tokens';

const require = createRequire(import.meta.url);

/** Reads the family name declared by a Fontsource stylesheet, such as `Inter`. */
function declaredFamily(stylesheet: string): string | undefined {
  const css = readFileSync(require.resolve(stylesheet), 'utf8');
  return /font-family: '([^']+)'/.exec(css)?.[1];
}

/** Reads the first family of a font stack, without its quotes. */
function firstFamily(stack: string): string | undefined {
  return stack.split(',')[0]?.trim().replace(/^"|"$/g, '');
}

describe('self-hosted fonts', () => {
  it('declare the text family that the sans token asks for', () => {
    expect(declaredFamily('@fontsource/inter/400.css')).toBe('Inter');
    expect(firstFamily(themeValues.light.font.sans)).toBe('Inter');
  });

  it('declare the title family that the display token asks for', () => {
    expect(declaredFamily('@fontsource/space-grotesk/600.css')).toBe('Space Grotesk');
    expect(firstFamily(themeValues.light.font.display)).toBe('Space Grotesk');
  });
});

describe('firstFamily', () => {
  it.each([
    ['"Space Grotesk", system-ui, sans-serif', 'Space Grotesk'],
    ['Inter, system-ui', 'Inter'],
    ['  Inter  ', 'Inter'],
    ['', ''],
  ])('reads %j as %j', (stack, expected) => {
    expect(firstFamily(stack)).toBe(expected);
  });
});
