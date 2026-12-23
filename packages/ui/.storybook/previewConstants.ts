import { darkTheme, lightTheme } from '@fanal/tokens';

// Constants of the stories alone, apart from constants.ts: they hold the classes of the
// vanilla-extract themes, which the interface of Storybook cannot bundle.

/** Name of the global that holds the theme of the stories, chosen in the toolbar. */
export const THEME_GLOBAL = 'theme';

/** Theme of the stories at first. */
export const DEFAULT_THEME = 'light';

/** Class of each theme of the stories, set on the root of the page. */
export const THEME_CLASS_NAMES = {
  light: lightTheme,
  dark: darkTheme,
} as const;

/**
 * Choices of the theme menu of the toolbar: « Clair » with a sun, « Sombre » with a moon, and
 * nothing else (SbStory mockup, decision of the designer of December 6, 2026).
 */
export const THEME_TOOLBAR_ITEMS = [
  { value: 'light', title: 'Clair', icon: 'sun' },
  { value: 'dark', title: 'Sombre', icon: 'moon' },
] as const;
