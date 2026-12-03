import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** Space under the "Nouvelle publication" link of the sidebar story. */
export const newPost = style({
  marginBlockEnd: vars.space[3],
});
