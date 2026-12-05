import { vars } from '@fanal/tokens';
import { FONT_WEIGHT } from '@fanal/ui/styles';
import { recipe } from '@vanilla-extract/recipes';

import type { AvatarShape, AvatarSize, AvatarTone } from './constants';

/**
 * Initials in a circle, by `size`: `sm` (32 px) for the author of a post to review, as in the
 * Dashboard mockup, `md` (36 px) for the workspace in the sidebar, `list` (40 px)
 * for a member of the team, `lg` (44 px) for the profile in the tablet rail and on the profile
 * page. By `tone`: the signal of the signed-in user, or the accent tint of the other members, as
 * in the Accounts mockup. By `shape`: a circle, or the rounded square of the workspace of the
 * Invitation mockup, whose 11 px take `radius.md`.
 */
export const avatarRecipe = recipe({
  base: {
    ...vars.text.label,
    fontWeight: FONT_WEIGHT.bold,
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: vars.size.controlSm,
    height: vars.size.controlSm,
    borderRadius: vars.radius.full,
    background: vars.color.signal,
    color: vars.color.onSignal,
  },
  variants: {
    size: {
      sm: { width: vars.size.badgeMd, height: vars.size.badgeMd },
      md: {},
      list: {
        ...vars.text.body,
        fontWeight: FONT_WEIGHT.bold,
        width: vars.size.controlMd,
        height: vars.size.controlMd,
      },
      lg: {
        ...vars.text.body,
        fontWeight: FONT_WEIGHT.bold,
        width: vars.size.controlLg,
        height: vars.size.controlLg,
      },
    } satisfies Record<AvatarSize, object>,
    tone: {
      signal: {},
      tint: { background: vars.color.accentTint, color: vars.color.ink },
    } satisfies Record<AvatarTone, object>,
    shape: {
      circle: {},
      square: { borderRadius: vars.radius.md },
    } satisfies Record<AvatarShape, object>,
  },
});
