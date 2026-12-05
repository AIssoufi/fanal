import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { TABLET_MEDIA } from '../../../styles/media';

/**
 * Band across the content, on the accent tint with the strong accent ink, over a line. On a phone,
 * one centered line, as the MobileDemo mockup draws it under the status bar, whose 38 px of room
 * the app leaves to the browser. From a tablet, the band of the DemoAccess mockup: 44 px high at
 * least, its 6 by 40 px of room taken as `space[2]` and `space[10]`.
 */
export const banner = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space[2],
  padding: `${vars.space[2]} ${vars.space[4]}`,
  background: vars.color.accentTint,
  color: vars.color.accentStrong,
  borderBottom: `${BORDER_WIDTH} solid ${vars.color.border}`,
  '@media': {
    [TABLET_MEDIA]: {
      justifyContent: 'flex-start',
      gap: vars.space[3],
      minHeight: vars.size.controlLg,
      paddingInline: vars.space[10],
    },
  },
});

/** Mark of information: 18 px from a tablet; the 14 px of the phone take `space[4]`. */
export const icon = style({
  flex: 'none',
  width: vars.space[4],
  height: vars.space[4],
  '@media': {
    [TABLET_MEDIA]: { width: vars.size.badgeXs, height: vars.size.badgeXs },
  },
});

/**
 * Sentence of the banner: 12 px in semibold on a phone, then 13 px in the regular weight, on a line
 * of 18 px (`label`) where the mockup gives 1.4.
 */
export const message = style({
  ...vars.text.caption,
  fontWeight: FONT_WEIGHT.semibold,
  '@media': {
    [TABLET_MEDIA]: {
      ...vars.text.label,
      flex: 1,
      fontWeight: FONT_WEIGHT.regular,
    },
  },
});

/** « Créer mon compte », 13 px in semibold, 44 px high to be easy to reach. */
export const link = style({
  ...vars.text.label,
  flex: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
  color: vars.color.accentStrong,
  selectors: {
    '&:hover': { color: vars.color.accentStrong },
    '&[aria-disabled="true"]': { cursor: 'progress' },
  },
});
