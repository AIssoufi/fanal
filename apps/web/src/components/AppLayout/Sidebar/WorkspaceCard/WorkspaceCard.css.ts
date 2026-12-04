import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Raised card at the bottom of the sidebar. Its 14 px padding takes `space[3]`; the grey of its
 * secondary texts (#A9B0B7) takes `on-nav-muted`, and its separator (#2F343A) `nav-active`.
 */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  marginTop: 'auto',
  padding: vars.space[3],
  borderRadius: vars.radius.lg,
  background: vars.color.navRaised,
});

/** Avatar, name and connected accounts of the workspace. */
export const workspace = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Column of two lines of text, cut with an ellipsis when too long. */
export const lines = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});

/** Name of the workspace. */
export const workspaceName = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Secondary line, such as "5 comptes connectés" or "Mon profil". */
export const meta = style({
  ...vars.text.caption,
  color: vars.color.onNavMuted,
});

/** Line between the workspace and the profile. */
export const separator = style({
  height: BORDER_WIDTH,
  background: vars.color.navActive,
});

/** Link to the profile, then the button that signs out. */
export const profileRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
});

/** Link to the profile, as high as a touch target, taking the room the button leaves. */
export const profile = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
  minHeight: vars.size.controlLg,
  borderRadius: vars.radius.sm,
  color: vars.color.onNav,
  textDecoration: 'none',
});

/** Name of the user. */
export const userName = style({
  ...vars.text.label,
});

/**
 * Icon button that signs out, in the grey of the secondary texts of the card, lit on hover with the
 * fill of the current entry of the sidebar.
 */
export const logOut = style({
  flex: 'none',
  color: vars.color.onNavMuted,
  selectors: {
    '&:hover:not(:disabled)': { background: vars.color.navActive, color: vars.color.onNav },
  },
});

/** Chevron at the end of the profile link. */
export const chevron = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
  color: vars.color.onNavMuted,
});
