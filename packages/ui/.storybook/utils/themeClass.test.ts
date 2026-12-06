import { describe, expect, it } from 'vitest';

import { applyThemeClass } from './themeClass';

/** Classes of two themes, as vanilla-extract names them. */
const CLASS_NAMES = { light: 'theme_light', dark: 'theme_dark' };

/**
 * Makes an element that already holds some classes.
 *
 * @param classes The classes of the element.
 * @returns The element.
 */
function elementWith(classes: string[]): HTMLElement {
  const element = document.createElement('div');
  element.classList.add(...classes);
  return element;
}

describe('applyThemeClass', () => {
  it('sets the class of the chosen theme', () => {
    const element = elementWith([]);

    const className = applyThemeClass({ element, classNames: CLASS_NAMES, theme: 'dark' });

    expect(className).toBe('theme_dark');
    expect(element.className).toBe('theme_dark');
  });

  it('replaces the class of the other theme and keeps the others', () => {
    const element = elementWith(['page', 'theme_light']);

    applyThemeClass({ element, classNames: CLASS_NAMES, theme: 'dark' });

    expect([...element.classList]).toEqual(['page', 'theme_dark']);
  });

  it('keeps a single class when the theme does not change', () => {
    const element = elementWith(['theme_dark']);

    applyThemeClass({ element, classNames: CLASS_NAMES, theme: 'dark' });

    expect([...element.classList]).toEqual(['theme_dark']);
  });

  it.each([undefined, null, '', 'sepia', 'toString', 42, true, { theme: 'dark' }])(
    'takes the fallback for the theme %j',
    (theme) => {
      const element = elementWith(['theme_dark']);

      const className = applyThemeClass({
        element,
        classNames: CLASS_NAMES,
        theme,
        fallback: 'light',
      });

      expect(className).toBe('theme_light');
      expect([...element.classList]).toEqual(['theme_light']);
    },
  );

  it('leaves no theme class for an unknown theme without a usable fallback', () => {
    const element = elementWith(['page', 'theme_dark']);

    expect(applyThemeClass({ element, classNames: CLASS_NAMES, theme: 'sepia' })).toBeUndefined();
    expect(
      applyThemeClass({ element, classNames: CLASS_NAMES, theme: 'sepia', fallback: 'sepia' }),
    ).toBeUndefined();
    expect([...element.classList]).toEqual(['page']);
  });

  it('does nothing without an element', () => {
    expect(
      applyThemeClass({ element: null, classNames: CLASS_NAMES, theme: 'dark' }),
    ).toBeUndefined();
    expect(applyThemeClass({ classNames: CLASS_NAMES, theme: 'dark' })).toBeUndefined();
  });

  it('sets no class without themes', () => {
    const element = elementWith(['page']);

    expect(applyThemeClass({ element, theme: 'dark', fallback: 'light' })).toBeUndefined();
    expect(applyThemeClass({ element, classNames: {}, theme: 'dark' })).toBeUndefined();
    expect([...element.classList]).toEqual(['page']);
  });
});
