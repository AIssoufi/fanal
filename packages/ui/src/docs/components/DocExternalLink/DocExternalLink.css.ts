import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { FONT_WEIGHT } from '../../../styles/constants';

/** A link that leaves the Storybook, opened in a new tab. */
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
    'a&:hover': { color: vars.color.accentStrong },
  },
});

/** Drawing of a link that leaves the Storybook. */
export const icon = style({
  flexShrink: 0,
  width: vars.space[4],
  height: vars.space[4],
});
