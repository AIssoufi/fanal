import { style } from '@vanilla-extract/css';

import { CODE_FONT_FAMILY } from '../../../constants';

/** Code in a sentence, in the monospace font, at the size of the sentence (SbButtonDocs). */
export const code = style({
  fontFamily: CODE_FONT_FAMILY,
  fontSize: 'inherit',
});
