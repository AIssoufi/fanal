import { createElement } from 'react';
import { addons, types } from 'storybook/manager-api';

import packageJson from '../package.json';
import { ApplicationLink } from './components/ApplicationLink/ApplicationLink';
import { APP_LINK_LABEL } from './constants';
import { createManagerTheme } from './utils/managerTheme';
import { formatTabTitle } from './utils/tabTitle';

/** Name of the addon of Fanal UI, which adds the link to the app to the toolbar. */
const ADDON_ID = 'fanal-ui';

// Interface of Storybook in the colors of Fanal (SbBrand mockup), the version of the kit beside
// the logo.
addons.setConfig({ theme: createManagerTheme({ version: packageJson.version }) });

addons.register(ADDON_ID, () => {
  addons.add(`${ADDON_ID}/application`, {
    type: types.TOOL,
    title: APP_LINK_LABEL,
    match: () => true,
    render: () => createElement(ApplicationLink),
  });
});

/** Gives the tab the title of Fanal UI, unless it already has it. */
function syncTabTitle() {
  const title = formatTabTitle(document.title);
  if (title !== document.title) {
    document.title = title;
  }
}

// Storybook writes « … ⋅ Storybook » at each entry opened: the title becomes « … – Fanal UI ».
new MutationObserver(syncTabTitle).observe(document.head, {
  childList: true,
  characterData: true,
  subtree: true,
});
syncTabTitle();
