import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

import { control } from '../Field/Field.css';

/** Text area of a field: the control style, taller, and resizable by the user. */
export const textArea = style([
  control,
  {
    height: 'auto',
    padding: vars.space[3],
    resize: 'vertical',
  },
]);
