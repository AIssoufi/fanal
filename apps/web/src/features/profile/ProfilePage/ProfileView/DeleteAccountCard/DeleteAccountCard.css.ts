import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

/** What the deletion does. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});

/** « Supprimer mon compte », in danger outline, as wide as its label. */
export const open = style({
  alignSelf: 'flex-start',
});
