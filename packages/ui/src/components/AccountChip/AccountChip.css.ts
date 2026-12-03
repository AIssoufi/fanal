import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { BORDER_WIDTH_STRONG, DISABLED_OPACITY, FONT_WEIGHT } from '../../styles/constants';

/**
 * Selectable chip of an account: the `fn-chip` class of the reference CSS. Its 60 px minimum
 * height and 190 px minimum width have no token: the content gives the height, and the grid of
 * the screen gives the width.
 */
export const chip = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  paddingBlock: vars.space[2],
  paddingInline: vars.space[3],
  border: `${BORDER_WIDTH_STRONG} solid ${vars.color.border}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface,
  color: vars.color.ink,
  textAlign: 'start',
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': {
      borderColor: vars.color.accent,
      background: vars.color.surfaceMuted,
    },
    '&:disabled': { opacity: DISABLED_OPACITY, cursor: 'not-allowed' },
  },
});

/** Column of the account name and its meta line. */
export const text = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

/** Name of the account, cut with an ellipsis when too long. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Network and handle of the account, cut with an ellipsis when too long. */
export const meta = style({
  ...vars.text.caption,
  overflow: 'hidden',
  color: vars.color.inkMuted,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Check mark, shown only when the chip is selected. */
export const check = style({
  flex: 'none',
  width: vars.space[5],
  height: vars.space[5],
  color: vars.color.accent,
  visibility: 'hidden',
  selectors: {
    [`${chip}[aria-pressed="true"] &`]: { visibility: 'visible' },
  },
});
