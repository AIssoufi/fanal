import { vars } from '@fanal/tokens';
import { PHONE_MEDIA } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { skeletonPulse } from '../../../../../styles/skeleton.css';

/** Bars of the skeleton, 20 px apart as the parts of the card. */
export const skeleton = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/**
 * A bar in the place of a text or a control, in `surfaceSunken` (#EEEFEC of the mockup), which
 * beats. Its radius of 6 px takes `radius.xs`; the title bar, 30 px high with a radius of 8, takes
 * the line of `display-md` and `radius.sm`; the controls are as high as the fields they stand for,
 * `control-lg`, or `control-xl` on a phone.
 */
export const bar = recipe({
  base: [
    skeletonPulse,
    {
      display: 'block',
      flex: 'none',
      height: vars.text.body.fontSize,
      borderRadius: vars.radius.xs,
      background: vars.color.surfaceSunken,
    },
  ],
  variants: {
    size: {
      line: {},
      caption: { height: vars.text.caption.fontSize },
      title: { height: vars.text.displayMd.lineHeight, borderRadius: vars.radius.sm },
      square: {
        width: vars.size.controlLg,
        height: vars.size.controlLg,
        borderRadius: vars.radius.md,
      },
      control: {
        width: '100%',
        height: vars.size.controlLg,
        borderRadius: vars.radius.md,
        '@media': { [PHONE_MEDIA]: { height: vars.size.controlXl } },
      },
    },
  },
  defaultVariants: { size: 'line' },
});

/** Box of the summary, as the one of the page, 16 px inside. */
export const summary = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: vars.space[4],
  borderRadius: vars.radius.lg,
  background: vars.color.ground,
});

/** The two bars beside the square, 8 px apart. */
export const names = style({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: vars.space[2],
});

/** Label and box of a field, 6 px apart as the fields (`space[2]`). */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});
