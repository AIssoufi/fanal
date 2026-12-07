import '@fanal/tokens/fonts';
import '../src/styles/global.css';

import type { Decorator, Preview } from '@storybook/react-vite';

import { ComponentDocsPage } from '../src/docs/pages/ComponentPage/ComponentDocsPage';

import {
  DEFAULT_THEME,
  THEME_CLASS_NAMES,
  THEME_GLOBAL,
  THEME_TOOLBAR_ITEMS,
} from './previewConstants';
import { applyThemeClass } from './utils/themeClass';

/** Sets the class of the theme chosen in the toolbar on the root of the page, then the story. */
const withThemeClass: Decorator = (Story, { globals }) => {
  applyThemeClass({
    element: document.documentElement,
    classNames: THEME_CLASS_NAMES,
    theme: globals[THEME_GLOBAL],
    fallback: DEFAULT_THEME,
  });
  return <Story />;
};

/**
 * Every story renders inside the light or dark theme class, picked in the toolbar as « Clair »
 * or « Sombre », centered on the canvas (SbStory mockup), and fails the accessibility check on
 * any axe violation.
 */
const preview: Preview = {
  decorators: [withThemeClass],
  globalTypes: {
    [THEME_GLOBAL]: {
      description: 'Thème des stories',
      toolbar: {
        title: 'Thème',
        icon: 'sun',
        items: [...THEME_TOOLBAR_ITEMS],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { [THEME_GLOBAL]: DEFAULT_THEME },
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' },
    // The « Documentation » entry of each component, as the SbButtonDocs mockup lays it out.
    docs: { page: ComponentDocsPage },
  },
};

export default preview;
