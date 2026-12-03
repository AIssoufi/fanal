import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../styles/constants';

/**
 * Link of the sidebar navigation, with its dot.
 *
 * The current item is styled from `aria-current`, so a router link that sets it on its own
 * (TanStack Router does) gets the same look. The 500 weight of the reference CSS takes the
 * regular weight of `body`, the style the design system gives to navigation.
 */
export const item = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  paddingBlock: 0,
  paddingInline: vars.space[3],
  borderRadius: vars.radius.md,
  color: vars.color.onNavMuted,
  textDecoration: 'none',
  '::before': {
    content: '""',
    flex: 'none',
    width: vars.space[2],
    height: vars.space[2],
    borderRadius: vars.radius.full,
    background: 'transparent',
  },
  selectors: {
    '&[aria-current="page"]': {
      fontWeight: FONT_WEIGHT.semibold,
      background: vars.color.navActive,
      color: vars.color.onNav,
    },
    '&[aria-current="page"]::before': { background: vars.color.signal },
  },
});

/** Count on the right of a navigation item. */
export const count = style({
  ...vars.text.caption,
  marginInlineStart: 'auto',
  color: vars.color.onNavMuted,
});
