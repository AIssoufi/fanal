import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { ROLE_SELECT_MIN_WIDTH } from './constants';

/** The label above the menu, 6 px apart. */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** « Rôle de Hugo Martin », as the labels of the fields, on a phone. */
export const label = style({
  ...vars.text.label,
  color: vars.color.inkSoft,
});

/** The menu and its mark, 150 px wide at least, as in the mockup. */
export const control = style({
  position: 'relative',
  minWidth: ROLE_SELECT_MIN_WIDTH,
});

/**
 * The menu in the frame of a field, in semibold, without the arrow of the system: the 36 px on
 * its right leave room for the mark, 12 px from the edge. While a change waits, it takes the grey
 * of the mockup.
 */
export const select = style({
  width: '100%',
  paddingInlineEnd: `calc(${vars.space[3]} + ${vars.space[4]} + ${vars.space[2]})`,
  fontWeight: FONT_WEIGHT.semibold,
  appearance: 'none',
  cursor: 'pointer',
  selectors: {
    '&[aria-disabled="true"]': {
      background: vars.color.ground,
      color: vars.color.inkMuted,
      cursor: 'progress',
    },
  },
});

/** The arrow or the turning mark, on the right of the menu, which lets the clicks through. */
export const mark = style({
  position: 'absolute',
  insetBlockStart: '50%',
  insetInlineEnd: vars.space[3],
  display: 'flex',
  transform: 'translateY(-50%)',
  color: vars.color.inkMuted,
  pointerEvents: 'none',
});

/** The arrow, 16 px in the soft ink. */
export const arrow = style({
  width: vars.space[4],
  height: vars.space[4],
  color: vars.color.inkSoft,
});
