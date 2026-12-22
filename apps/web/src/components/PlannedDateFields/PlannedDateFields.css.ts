import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { FIELD_MIN_WIDTH } from './constants';
import type { PlannedDateLayout } from './types';

/** The fields and the usual slots, one under the other. */
export const planned = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** Date and time side by side, and the time zone with them in the `inline` layout. */
export const fieldsRecipe = recipe({
  base: { display: 'grid' },
  variants: {
    layout: {
      inline: {
        gridTemplateColumns: `repeat(auto-fit, minmax(${FIELD_MIN_WIDTH}, 1fr))`,
        gap: vars.space[3],
      },
      stacked: {
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: vars.space[4],
      },
    } satisfies Record<PlannedDateLayout, object>,
  },
});

/** « Créneaux habituels : … » under the date and the time (MobileCompose mockup). */
export const slots = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  margin: 0,
  color: vars.color.inkMuted,
});
