import { vars } from '@fanal/tokens';
import { recipe } from '@vanilla-extract/recipes';

import type { PillStatus } from '../../constants/postStatuses';
import { BORDER_WIDTH, FONT_WEIGHT } from '../../styles/constants';

/** Look of a draft, dashed on the surface, which a post sent back by a review keeps. */
const DRAFT_LOOK = {
  borderStyle: 'dashed',
  borderColor: vars.color.draftBorder,
  background: vars.color.surface,
  color: vars.color.inkSoft,
} as const;

/**
 * Class of a status pill, by `status`.
 *
 * The base holds the published look; the `fn-tag` class of the reference CSS. The failed look
 * takes the danger tint of the badge of the PublishFailed mockup. The states of a review follow
 * the StatusPill README: « À valider » on the warning tint, never the signal color, which is the
 * light of the brand and no state; « Modifications demandées » as a draft, since it is one.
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
      draft: DRAFT_LOOK,
      failed: {
        borderColor: vars.color.dangerTint,
        background: vars.color.dangerTint,
        color: vars.color.danger,
      },
      pending_review: {
        borderColor: vars.color.warningTint,
        background: vars.color.warningTint,
        color: vars.color.onWarningTint,
      },
      changes_requested: DRAFT_LOOK,
    } satisfies Record<PillStatus, object>,
  },
});
