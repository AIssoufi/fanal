import '@fanal/tokens/fonts';
import '../src/styles/global.css';

import { darkTheme, lightTheme } from '@fanal/tokens';
import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/react-vite';

/**
 * Every story renders inside the light or dark theme class, picked in the toolbar, and fails
 * the accessibility check on any axe violation.
 */
const preview: Preview = {
  decorators: [
    withThemeByClassName({
      themes: { light: lightTheme, dark: darkTheme },
      defaultTheme: 'light',
      parentSelector: 'html',
    }),
  ],
  parameters: {
    a11y: { test: 'error' },
  },
};

export default preview;
