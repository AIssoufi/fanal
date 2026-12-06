import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../styles/media';

/** Titles on the left, actions on the right, aligned on their bottom. */
export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: vars.space[4],
});

/**
 * Short text above the title; the 6 px gap of the mockups takes `space[2]`, the 2 px of the
 * phone mockups `space[1]`.
 */
export const titles = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  '@media': {
    [PHONE_MEDIA]: { gap: vars.space[1] },
  },
});

/** Text above the title, such as "Compte", in the size of a label but not its weight. */
export const eyebrow = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Title of the page, in the `display-xl` style, and `display-md` (24 px) on a phone. */
export const title = style({
  ...vars.text.displayXl,
  margin: 0,
  color: vars.color.ink,
  '@media': {
    [PHONE_MEDIA]: vars.text.displayMd,
  },
});

/** Actions of the page, with the sentence under them, aligned on the right. */
export const side = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: vars.space[2],
});

/** Sentence under the actions, in the style of a hint. */
export const actionsNote = style({
  ...vars.text.caption,
  margin: 0,
  color: vars.color.inkMuted,
  textAlign: 'end',
});

/** Actions of the page, such as the status and the "Enregistrer" button. */
export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[3],
});
