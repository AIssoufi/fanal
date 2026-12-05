import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/** The two links, 20 px apart, centered or at the start. */
export const links = recipe({
  base: {
    ...vars.text.label,
    fontWeight: 'normal',
    display: 'flex',
    flexWrap: 'wrap',
    gap: vars.space[5],
  },
  variants: {
    align: {
      center: { justifyContent: 'center' },
      start: { justifyContent: 'flex-start' },
    },
  },
});

/** A link, 13 px in the soft ink, a touch target of `control-lg`. */
export const link = style({
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: vars.size.controlLg,
  color: vars.color.inkSoft,
});
