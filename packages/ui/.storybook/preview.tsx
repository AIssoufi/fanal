import '@fanal/tokens/fonts';
import '../src/styles/global.css';

import { darkTheme, lightTheme } from '@fanal/tokens';
import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/react-vite';

/** Theme of the stories at first, as named in the toolbar. */
const DEFAULT_THEME = 'Clair';

/**
 * Every story renders inside the light or dark theme class, picked in the toolbar as « Clair »
 * or « Sombre », centered on the canvas (SbStory mockup), and fails the accessibility check on
 * any axe violation.
 */
const preview: Preview = {
  decorators: [
    withThemeByClassName({
      themes: { [DEFAULT_THEME]: lightTheme, Sombre: darkTheme },
      defaultTheme: DEFAULT_THEME,
      parentSelector: 'html',
    }),
  ],
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' },
  },
};

export default preview;
