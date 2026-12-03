import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Navigation-colored backdrop, to show a component as it appears in the sidebar. */
export const navBackdrop = style({
  display: 'inline-flex',
  padding: vars.space[4],
  borderRadius: vars.radius.md,
  background: vars.color.nav,
});

/** The sidebar navigation list, as the `fn-nav` class of the design system lays it out. */
export const navColumn = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  width: vars.size.sidebarWidth,
  padding: vars.space[3],
  background: vars.color.nav,
  color: vars.color.onNav,
});

/** Lays out side by side the components of a story that shows several of them. */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: vars.space[3],
});
