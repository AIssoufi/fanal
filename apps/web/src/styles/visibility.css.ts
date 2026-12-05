import { style, type StyleRule } from '@vanilla-extract/css';

import { BELOW_DESKTOP_MEDIA, DESKTOP_MEDIA, PHONE_MEDIA, TABLET_MEDIA } from './media';

/**
 * Hides an element on some screens, for a part of a page that a mockup shows only on others.
 * Hidden, it leaves the accessibility tree too. Each class only hides: `!important` keeps it
 * above the display that the element's own style gives it, whatever their order in the CSS.
 */
const HIDDEN = 'none !important';

/** Hidden on a phone, shown from a tablet. */
export const hiddenOnPhone = style({
  '@media': { [PHONE_MEDIA]: { display: HIDDEN } },
});

/** Shown on a phone only. */
export const phoneOnly = style({
  '@media': { [TABLET_MEDIA]: { display: HIDDEN } },
});

/** Shown on a desktop only, hidden on phones and tablets. */
export const desktopOnly = style({
  '@media': { [BELOW_DESKTOP_MEDIA]: { display: HIDDEN } },
});

/** Shown on phones and tablets, hidden on a desktop. */
export const belowDesktopOnly = style({
  '@media': { [DESKTOP_MEDIA]: { display: HIDDEN } },
});

/**
 * Hides a text from sight but keeps it for screen readers, as the `visuallyHidden` style of
 * `@fanal/ui` does: the 1 px box and the clip path are the usual technique, not design values.
 */
const VISUALLY_HIDDEN: StyleRule = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** Out of sight on a phone but read by screen readers, such as the full text of a short one. */
export const visuallyHiddenOnPhone = style({
  '@media': { [PHONE_MEDIA]: VISUALLY_HIDDEN },
});

/** Out of sight on phones and tablets but read by screen readers. */
export const visuallyHiddenBelowDesktop = style({
  '@media': { [BELOW_DESKTOP_MEDIA]: VISUALLY_HIDDEN },
});

/** Out of sight from a tablet but read by screen readers, such as a label that a phone shows. */
export const visuallyHiddenFromTablet = style({
  '@media': { [TABLET_MEDIA]: VISUALLY_HIDDEN },
});
