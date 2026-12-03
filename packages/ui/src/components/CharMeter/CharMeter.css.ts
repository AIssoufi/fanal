import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import type { CountLevel } from '../../constants/characterCount';
import { FONT_WEIGHT } from '../../styles/constants';

/** Row of the gauge and its value. */
export const meter = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

/** Track of the gauge, a thin rounded line. */
export const track = style({
  flex: 1,
  height: vars.space[1],
  overflow: 'hidden',
  borderRadius: vars.radius.full,
  background: vars.color.surfaceSunken,
});

/** Filled part of the gauge, by `level`; its width is set inline from the count. */
export const barRecipe = recipe({
  base: {
    height: '100%',
    background: vars.color.accent,
  },
  variants: {
    level: {
      ok: {},
      near: { background: vars.color.warning },
      over: { background: vars.color.dangerStrong },
    } satisfies Record<CountLevel, object>,
  },
});

/** Count against the limit, by `level`. */
export const valueRecipe = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.semibold,
    flex: 'none',
    color: vars.color.inkMuted,
  },
  variants: {
    level: {
      ok: {},
      near: {},
      over: { color: vars.color.danger },
    } satisfies Record<CountLevel, object>,
  },
});
