import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

/** List of the rules, side by side, wrapping on a narrow card. */
export const list = style({
  ...vars.text.caption,
  display: 'flex',
  flexWrap: 'wrap',
  rowGap: vars.space[2],
  columnGap: vars.space[4],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** One rule: its mark, then its label, dark green once met. */
export const rule = recipe({
  base: {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    color: vars.color.inkMuted,
  },
  variants: {
    isMet: {
      true: { color: vars.color.accentStrong },
      false: {},
    },
  },
});

/** Round mark of a rule, grey until the rule is met, then accent with a tick (14 px: `space[4]`). */
export const mark = recipe({
  base: {
    flex: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: vars.space[4],
    height: vars.space[4],
    borderRadius: vars.radius.full,
    background: vars.color.borderStrong,
    color: vars.color.onAccent,
  },
  variants: {
    isMet: {
      true: { background: vars.color.accent },
      false: {},
    },
  },
});

/** Tick inside a met rule. */
export const tick = style({
  width: vars.space[3],
  height: vars.space[3],
});
