import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** The pill of the role and the review line, 8 px apart. */
export const role = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[2],
});

/** « Publie sans validation », 13 px in the muted ink. */
export const review = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** What the visitor may do. */
export const text = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkSoft,
});
