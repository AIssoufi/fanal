import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';

import { FIELD_MIN_WIDTH } from './constants';

/** Modes, the fields of "Programmer" and the sentence, spaced by 16 px. */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[4],
});

/** Fields of the planned date and the repetition, across the whole card. */
export const schedule = style({
  alignSelf: 'stretch',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Date, time and time zone, side by side while the room allows. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(${FIELD_MIN_WIDTH}, 1fr))`,
  gap: vars.space[3],
});

/** "Répéter cette publication chaque jour", a 44 px tall target. */
export const repeat = style({
  ...vars.text.body,
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: vars.size.controlLg,
  color: vars.color.ink,
  cursor: 'pointer',
});

/** Box of the repetition, in the accent color. */
export const checkbox = style({
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
  margin: 0,
  accentColor: vars.color.accent,
  cursor: 'inherit',
});

/** Sentence of what the primary button will do, on the ground color. */
export const summary = style({
  ...vars.text.body,
  alignSelf: 'stretch',
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.md,
  background: vars.color.ground,
  color: vars.color.inkSoft,
});

/** Clock before the sentence. */
export const summaryIcon = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
});

/** « Créneaux habituels : … » under the date and the time (MobileCompose mockup). */
export const slots = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});
