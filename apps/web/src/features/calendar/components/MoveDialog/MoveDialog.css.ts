import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { PHONE_MEDIA } from '../../../../styles/media';

/** The notice of a failure, the fields and the line on the date chosen, 16 px apart. */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/** « Samedi 5 décembre à 12 h 00 », after its clock. */
export const chosenDate = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  margin: 0,
  fontWeight: FONT_WEIGHT.semibold,
});

/** Clock before the date chosen. */
export const chosenDateIcon = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
  color: vars.color.accent,
});

/** What a daily post does next, on the accent tint. */
export const daily = style({
  ...vars.text.body,
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.md,
  background: vars.color.accentTint,
  color: vars.color.onAccentTint,
});

/** « Déplacer », across the panel of a phone and 48 px high, as its fields. */
export const submit = style({
  '@media': {
    [PHONE_MEDIA]: {
      selectors: { '&&': { width: '100%', minHeight: vars.size.controlXl } },
    },
  },
});
