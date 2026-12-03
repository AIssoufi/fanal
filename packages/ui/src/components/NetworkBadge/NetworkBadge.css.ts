import { vars } from '@fanal/tokens';
import { recipe } from '@vanilla-extract/recipes';

import type { Network } from '../../constants/networks';
import { FONT_WEIGHT } from '../../styles/constants';
import type { NetworkBadgeSize } from './types';

/**
 * Class of a network badge, by `size` and `network`.
 *
 * The base holds the medium size, so an unknown size still renders a readable badge. The 10 and
 * 8 px texts of the reference CSS take the nearest text style, `micro` (11 px).
 */
export const networkBadgeRecipe = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.bold,
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: vars.size.badgeMd,
    height: vars.size.badgeMd,
    borderRadius: vars.radius.sm,
    color: vars.color.onNetwork,
  },
  variants: {
    size: {
      md: {},
      sm: {
        ...vars.text.micro,
        fontWeight: FONT_WEIGHT.bold,
        width: vars.size.badgeSm,
        height: vars.size.badgeSm,
      },
      xs: {
        ...vars.text.micro,
        fontWeight: FONT_WEIGHT.bold,
        width: vars.size.badgeXs,
        height: vars.size.badgeXs,
        borderRadius: vars.radius.xs,
      },
    } satisfies Record<NetworkBadgeSize, object>,
    network: {
      facebook: { background: vars.color.netFacebook },
      linkedin: { background: vars.color.netLinkedin },
      youtube: { background: vars.color.netYoutube },
      tiktok: { background: vars.color.netTiktok },
      x: { background: vars.color.netX },
    } satisfies Record<Network, object>,
  },
  defaultVariants: { size: 'md' },
});
