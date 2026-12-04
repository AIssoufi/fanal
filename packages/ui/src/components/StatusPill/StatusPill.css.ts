import { vars } from '@fanal/tokens';
import { recipe } from '@vanilla-extract/recipes';

import type { PostStatus } from '../../constants/postStatuses';
import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';

/**
 * Class of a status pill, by `status`.
 *
 * The base holds the published look; the `fn-tag` class of the reference CSS. The failed look
 * takes the danger tint of the badge of the PublishFailed mockup.
 */
export const statusPillRecipe = recipe({
  base: {
    ...vars.text.caption,
    fontWeight: FONT_WEIGHT.semibold,
    display: 'inline-flex',
    alignItems: 'center',
    height: vars.space[6],
    paddingBlock: 0,
    paddingInline: vars.space[3],
    border: `${BORDER_WIDTH} solid ${vars.color.border}`,
    borderRadius: vars.radius.full,
    background: vars.color.ground,
    color: vars.color.inkMuted,
    whiteSpace: 'nowrap',
  },
  variants: {
    status: {
      published: {},
      scheduled: {
        borderColor: vars.color.accentTint,
        background: vars.color.accentTint,
        color: vars.color.onAccentTint,
      },
      draft: {
        borderStyle: 'dashed',
        borderColor: vars.color.draftBorder,
        background: vars.color.surface,
        color: vars.color.inkSoft,
      },
      failed: {
        borderColor: vars.color.dangerTint,
        background: vars.color.dangerTint,
        color: vars.color.danger,
      },
    } satisfies Record<PostStatus, object>,
  },
});
