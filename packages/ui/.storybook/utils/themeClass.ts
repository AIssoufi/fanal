/** Parameters of {@link applyThemeClass}. */
export interface ApplyThemeClassParams {
  /** Element that takes the class, the root of the page in Storybook; nothing happens without it. */
  element?: Element | null;
  /** Class of each theme, by its name. */
  classNames?: Readonly<Record<string, string>>;
  /** Name of the chosen theme, as the toolbar stores it: any value may come from the address. */
  theme?: unknown;
  /** Name of the theme to use when the chosen one is unknown. */
  fallback?: string;
}

/**
 * Sets the class of a theme on an element, and removes those of the other themes, so that one
 * theme alone applies. An unknown theme, such as a value typed in the address, takes the
 * fallback.
 *
 * @param params The element, the classes of the themes, the chosen theme and the fallback.
 * @returns The class set, or `undefined` when there is no element or no class for the theme.
 * @example
 * applyThemeClass({
 *   element: document.documentElement,
 *   classNames: { light: lightTheme, dark: darkTheme },
 *   theme: 'dark',
 *   fallback: 'light',
 * }); // darkTheme
 */
export function applyThemeClass({
  element,
  classNames = {},
  theme,
  fallback,
}: ApplyThemeClassParams): string | undefined {
  if (!element) {
    return undefined;
  }

  element.classList.remove(...Object.values(classNames));
  const isKnownTheme = typeof theme === 'string' && Object.hasOwn(classNames, theme);
  const name = isKnownTheme ? theme : fallback;
  const hasClass = name !== undefined && Object.hasOwn(classNames, name);
  const className = hasClass ? classNames[name] : undefined;
  if (className === undefined) {
    return undefined;
  }
  element.classList.add(className);
  return className;
}
