import { describe, expect, it } from 'vitest';

import { themeValues } from '../generated/tokens';
import { vars } from './contract.css';
import { darkTheme, lightTheme } from './themes.css';

/** Lists every leaf of an object as `[path, value]`, such as `['color.ink', 'var(--…)']`. */
function leaves(value: object, prefix = ''): [string, unknown][] {
  return Object.entries(value).flatMap(([key, child]): [string, unknown][] =>
    typeof child === 'object' && child !== null
      ? leaves(child as object, `${prefix}${key}.`)
      : [[`${prefix}${key}`, child]],
  );
}

describe('theme contract', () => {
  it('has one CSS variable per token of the generated values', () => {
    const contractPaths = leaves(vars).map(([path]) => path);
    const tokenPaths = leaves(themeValues.light).map(([path]) => path);

    expect(contractPaths).toEqual(tokenPaths);
  });

  it('exposes every token as a CSS variable reference', () => {
    const notVariables = leaves(vars).filter(
      ([, value]) => typeof value !== 'string' || !/^var\(--[\w-]+\)$/.test(value),
    );

    expect(notVariables).toEqual([]);
  });

  it('gives each token its own variable', () => {
    const variables = leaves(vars).map(([, value]) => value);

    expect(new Set(variables).size).toBe(variables.length);
  });
});

describe('themes', () => {
  it('are two distinct, non-empty class names', () => {
    expect(lightTheme).toMatch(/\S/);
    expect(darkTheme).toMatch(/\S/);
    expect(lightTheme).not.toBe(darkTheme);
  });
});
