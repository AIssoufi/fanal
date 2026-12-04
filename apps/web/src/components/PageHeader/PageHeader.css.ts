import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

/** Titles on the left, actions on the right, aligned on their bottom. */
export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: vars.space[4],
});

/** Short text above the title; the 6 px gap of the mockups takes `space[2]`. */
export const titles = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Text above the title, such as "Compte", in the size of a label but not its weight. */
export const eyebrow = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Title of the page, in the `display-xl` style. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
  color: vars.color.ink,
});

/** Actions of the page, such as the status and the "Enregistrer" button. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});
