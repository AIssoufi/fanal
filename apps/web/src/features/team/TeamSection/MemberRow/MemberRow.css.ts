import { vars } from '@fanal/tokens';
import { BORDER_WIDTH, FONT_WEIGHT } from '@fanal/ui/styles';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { MEMBER_IDENTITY_BASIS, REVIEW_CELL_MIN_WIDTH } from './constants';

/**
 * Row of a member, under a line in `surfaceSunken`; its parts wrap on a narrow screen. The 14 px
 * above and under it take `space[4]`.
 */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${vars.space[3]} ${vars.space[4]}`,
  paddingBlock: vars.space[4],
  borderTop: `${BORDER_WIDTH} solid ${vars.color.surfaceSunken}`,
});

/** Name above the address, which takes the room left. */
export const identity = style({
  flex: `1 1 ${MEMBER_IDENTITY_BASIS}`,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

/** Name of the member. */
export const name = style({
  ...vars.text.body,
  fontWeight: FONT_WEIGHT.semibold,
  color: vars.color.ink,
});

/** Address of the member, which may break anywhere. */
export const email = style({
  ...vars.text.caption,
  color: vars.color.inkMuted,
  overflowWrap: 'anywhere',
});

/**
 * Role in a pill, by `admin`: the accent tint for an admin, `surfaceSunken` for the others. Its
 * 28 px of height take 24 px, as the status pills.
 */
export const rolePill = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.semibold,
    display: 'inline-flex',
    alignItems: 'center',
    height: vars.space[6],
    paddingInline: vars.space[3],
    borderRadius: vars.radius.full,
    background: vars.color.surfaceSunken,
    color: vars.color.inkSoft,
    whiteSpace: 'nowrap',
  },
  variants: {
    admin: {
      true: { background: vars.color.accentTint, color: vars.color.onAccentTint },
      false: {},
    },
  },
});

/** Review of the member, 220 px wide at least so that the pills line up. */
export const review = style({
  ...vars.text.label,
  fontWeight: FONT_WEIGHT.regular,
  minWidth: REVIEW_CELL_MIN_WIDTH,
  color: vars.color.inkMuted,
});
