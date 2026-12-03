import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { DESKTOP_MEDIA, TABLET_MEDIA } from '../../styles/media';
import { RAIL_WIDTH } from './constants';

/**
 * Page of a signed-in user: the content above the tab bar on a phone, beside the rail on a
 * tablet, beside the sidebar on a desktop. A hidden navigation takes no grid cell.
 */
export const layout = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100dvh',
  background: vars.color.ground,
  '@media': {
    [TABLET_MEDIA]: {
      display: 'grid',
      gridTemplateColumns: `${RAIL_WIDTH} minmax(0, 1fr)`,
    },
    [DESKTOP_MEDIA]: {
      gridTemplateColumns: `${vars.size.sidebarWidth} minmax(0, 1fr)`,
    },
  },
});

/** Place of a side navigation: as high as the screen, it stays while the page scrolls. */
const sideSlot = style({
  position: 'sticky',
  top: 0,
  height: '100dvh',
});

/** Place of the sidebar, shown on a desktop only. */
export const sidebarSlot = style([
  sideSlot,
  {
    display: 'none',
    '@media': { [DESKTOP_MEDIA]: { display: 'block' } },
  },
]);

/** Place of the rail, shown on a tablet only. */
export const railSlot = style([
  sideSlot,
  {
    display: 'none',
    '@media': {
      [TABLET_MEDIA]: { display: 'block' },
      [DESKTOP_MEDIA]: { display: 'none' },
    },
  },
]);

/** Content of the page. */
export const main = style({
  flex: 1,
  minWidth: 0,
});

/** Place of the tab bar, at the bottom of a phone screen while the page scrolls. */
export const tabBarSlot = style({
  position: 'sticky',
  bottom: 0,
  '@media': { [TABLET_MEDIA]: { display: 'none' } },
});
