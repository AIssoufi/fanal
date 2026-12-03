import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Dark column of the tablet navigation, from the TabletRail mockup. */
export const rail = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
  height: '100%',
  overflowY: 'auto',
  padding: `${vars.space[5]} ${vars.space[2]}`,
  background: vars.color.nav,
});

/** Logo, apart from the entries. */
export const logo = style({
  flex: 'none',
  marginBottom: vars.space[3],
});

/**
 * Square link to the composer. The mockup draws it at 52 px with a 16 px radius: it takes the
 * nearest tokens, `control-lg` and `radius-xl`.
 */
export const compose = style({
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  marginBottom: vars.space[3],
  borderRadius: vars.radius.xl,
  background: vars.color.signal,
  color: vars.color.onSignal,
});

/**
 * Entry of the rail: its icon above its label, as wide as the rail. Its 56 px minimum height
 * comes from the touch target and the padding.
 */
export const item = style({
  ...vars.text.micro,
  fontWeight: FONT_WEIGHT.semibold,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[1],
  width: '100%',
  minHeight: vars.size.controlLg,
  paddingBlock: vars.space[2],
  borderRadius: vars.radius.lg,
  color: vars.color.onNavMuted,
  textDecoration: 'none',
  selectors: {
    '&[aria-current="page"]': {
      background: vars.color.navActive,
      color: vars.color.onNav,
    },
  },
});

/** Link to the profile, at the bottom. */
export const profile = style({
  flex: 'none',
  marginTop: 'auto',
  borderRadius: vars.radius.full,
  textDecoration: 'none',
});
