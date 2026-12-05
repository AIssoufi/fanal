import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { SCHEDULE_BUTTON_MIN_HEIGHT } from './constants';

/** The button and what the date lacks, under it. */
export const schedule = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/**
 * Button of "Programmation", a card of the surface 56 px high: its 8 px by 14 px of room take
 * `space[2]` and `space[4]`, its 14 px corners `radius.xl`.
 */
export const button = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  justifyContent: 'center',
  minHeight: SCHEDULE_BUTTON_MIN_HEIGHT,
  padding: `${vars.space[2]} ${vars.space[4]}`,
  border: `${BORDER_WIDTH} solid ${vars.color.border}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface,
  color: vars.color.ink,
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': {
      outline: `${FOCUS_RING_WIDTH} solid ${vars.color.accent}`,
      outlineOffset: FOCUS_RING_OFFSET,
    },
  },
});

/** The same button, bordered in the danger color while the date lacks. */
export const buttonInvalid = style([button, { borderColor: vars.color.danger }]);

/** « Programmation », 12 px in the muted ink. */
export const label = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
});

/** « Jeudi 10 déc. à 09 h 30 », 15 px in semibold. */
export const value = style({
  ...vars.text.bodyLg,
  fontWeight: FONT_WEIGHT.semibold,
});

/**
 * « Quand publier ? », a panel across the bottom of the screen, its top corners rounded: the
 * 20 px of the mockup take `radius.2xl`. The doubled class beats the size of the dialog.
 */
export const sheet = style({
  selectors: {
    '&&': {
      width: '100%',
      maxWidth: '100%',
      margin: 'auto 0 0',
      borderRadius: `${vars.radius['2xl']} ${vars.radius['2xl']} 0 0`,
    },
  },
});

/** « Valider l’horaire », across the panel. */
export const confirm = style({
  width: '100%',
});
