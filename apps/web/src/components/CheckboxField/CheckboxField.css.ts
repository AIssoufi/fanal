import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import type { CheckboxFieldSize } from './constants';

/**
 * Row of the box and its label, the whole row clickable. `body` is the "Rester connecté" row of
 * the Login mockup, 44 px high; `small` the terms of the Signup mockup, whose 13 px take the
 * size of `label` in a regular weight; `label` the review of a member in the Accounts mockup, 13
 * px in the ink, 44 px high. The 10 px of the mockup between the box and its label take
 * `space[3]`.
 */
export const row = recipe({
  base: {
    display: 'flex',
    gap: vars.space[3],
    cursor: 'pointer',
  },
  variants: {
    size: {
      body: {
        ...vars.text.body,
        alignItems: 'center',
        minHeight: vars.size.controlLg,
        color: vars.color.ink,
      },
      small: {
        ...vars.text.label,
        fontWeight: FONT_WEIGHT.regular,
        alignItems: 'flex-start',
        color: vars.color.inkSoft,
      },
      label: {
        ...vars.text.label,
        fontWeight: FONT_WEIGHT.regular,
        alignItems: 'center',
        minHeight: vars.size.controlLg,
        color: vars.color.ink,
      },
    } satisfies Record<CheckboxFieldSize, object>,
  },
  defaultVariants: { size: 'body' },
});

/** Native box, 18 px as in the mockups (`badge-xs`), ticked in the accent color. */
export const box = style({
  flex: 'none',
  width: vars.size.badgeXs,
  height: vars.size.badgeXs,
  margin: 0,
  accentColor: vars.color.accent,
  cursor: 'pointer',
});
