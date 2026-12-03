import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/**
 * Bar of tabs at the bottom of a phone screen, from the MobileTabBar mockup. Its 84 px height
 * comes from the tabs and its padding, the larger one at the bottom keeping clear of the home
 * indicator.
 */
export const tabBar = style({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-around',
  padding: `${vars.space[2]} ${vars.space[2]} ${vars.space[5]}`,
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  background: vars.color.surface,
});

/** Tab: its icon above its label, in the accent color when current. */
export const tab = style({
  ...vars.text.micro,
  fontWeight: FONT_WEIGHT.semibold,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[1],
  minWidth: vars.size.controlLg,
  minHeight: vars.size.controlLg,
  paddingBlock: vars.space[1],
  paddingInline: vars.space[2],
  borderRadius: vars.radius.lg,
  color: vars.color.inkMuted,
  textDecoration: 'none',
  selectors: {
    '&[aria-current="page"]': { color: vars.color.accent },
  },
});

/**
 * Square link to the composer, between the tabs. The mockup draws it at 56 px with an 18 px
 * radius: it takes the nearest tokens, `control-lg` and `radius-xl`.
 */
export const compose = style({
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: vars.size.controlLg,
  height: vars.size.controlLg,
  borderRadius: vars.radius.xl,
  background: vars.color.signal,
  color: vars.color.onSignal,
});
