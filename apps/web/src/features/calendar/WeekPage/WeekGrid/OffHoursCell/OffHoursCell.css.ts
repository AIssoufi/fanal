import { vars } from '@fanal/tokens';
import { BORDER_WIDTH } from '@fanal/ui/styles';
import { style, styleVariants } from '@vanilla-extract/css';

/**
 * Line that parts a row out of the hours from the hours: under « Avant 8 h », above « Après 19 h ».
 * It is drawn inside the row, so that the row keeps the height of its posts, in the day as in the
 * column of the hours.
 */
export const rowLine = styleVariants({
  before: { boxShadow: `inset 0 calc(-1 * ${BORDER_WIDTH}) 0 ${vars.color.border}` },
  after: { boxShadow: `inset 0 ${BORDER_WIDTH} 0 ${vars.color.border}` },
});

/** Cell of a day in a row out of the hours, which its posts sit in, one under the other. */
export const cell = style({
  position: 'relative',
  flex: 'none',
  boxSizing: 'border-box',
});
