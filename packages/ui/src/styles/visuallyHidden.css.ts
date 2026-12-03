import { style } from '@vanilla-extract/css';

/**
 * Hides a text from sight but keeps it for screen readers, such as the sentence that explains a
 * count past its limit. The 1 px box and the clip path are the usual technique, not design values.
 */
export const visuallyHidden = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
});
