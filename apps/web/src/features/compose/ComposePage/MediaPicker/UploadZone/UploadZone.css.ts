import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { UPLOAD_ICON_SIZE, UPLOAD_ZONE_BORDER_WIDTH, UPLOAD_ZONE_MIN_HEIGHT } from './constants';

/** Dashed zone where files are dropped (MediaPicker mockup), tinted while files hover it. */
export const zoneRecipe = recipe({
  base: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: vars.space[3],
    boxSizing: 'border-box',
    minHeight: UPLOAD_ZONE_MIN_HEIGHT,
    padding: vars.space[6],
    border: `${UPLOAD_ZONE_BORDER_WIDTH} dashed ${vars.color.borderStrong}`,
    borderRadius: vars.radius.xl,
    background: vars.color.surfaceMuted,
    textAlign: 'center',
  },
  variants: {
    dragging: {
      true: { borderColor: vars.color.accent, background: vars.color.accentTint },
      false: {},
    },
  },
});

/** Upload icon above the texts. */
export const icon = style({
  width: UPLOAD_ICON_SIZE,
  height: UPLOAD_ICON_SIZE,
  color: vars.color.inkSoft,
});

/** "Déposez vos fichiers ici". */
export const title = style({
  ...vars.text.title,
  margin: 0,
});

/** "Images ou vidéos depuis votre ordinateur", and "Envoi en cours…". */
export const hint = style({
  ...vars.text.body,
  margin: 0,
  color: vars.color.inkMuted,
});

/** Files that did not join the library, one message each, in the danger color. */
export const errors = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  margin: 0,
  padding: `${vars.space[3]} ${vars.space[3]}`,
  borderRadius: vars.radius.sm,
  background: vars.color.dangerTint,
  color: vars.color.danger,
  listStyle: 'none',
  textAlign: 'left',
});
