import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH, FONT_WEIGHT } from '../../../../styles/constants';

/** The version on the left, the links on the right, under a rule. */
export const footer = style({
  ...vars.text.caption,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  paddingTop: vars.space[5],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.border}`,
  color: vars.color.inkMuted,
});

/** The links. */
export const links = style({
  display: 'flex',
  gap: vars.space[5],
});

/** A link, opened in a new tab. */
export const link = style({
  ...vars.text.label,
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  minHeight: vars.size.controlLg,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.accent,
  textDecoration: 'none',
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
  },
});

/** Drawing of a link that leaves the Storybook. */
export const icon = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
});
