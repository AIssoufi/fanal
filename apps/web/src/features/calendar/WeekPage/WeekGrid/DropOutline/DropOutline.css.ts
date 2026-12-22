import { vars } from '@fanal/tokens';
import { MOVE_OUTLINE_WIDTH } from '@fanal/ui/styles';
import { style, styleVariants } from '@vanilla-extract/css';

import { WEEK_EVENT_INSET_PX, WEEK_EVENT_OFFSET_PX } from '../../../constants/calendar';
import { WEEK_EVENT_HEIGHT_PX } from '../constants';

/** Frame at the place of a post, over the posts already there. */
const frame = style({
  position: 'absolute',
  left: `${String(WEEK_EVENT_INSET_PX)}px`,
  right: `${String(WEEK_EVENT_INSET_PX)}px`,
  boxSizing: 'border-box',
  overflow: 'hidden',
  borderRadius: vars.radius.sm,
  pointerEvents: 'none',
});

/** Look of the place: dashed when it takes the post, on the danger tint when it refuses it. */
export const outline = styleVariants({
  open: [
    frame,
    {
      border: `${MOVE_OUTLINE_WIDTH} dashed ${vars.color.accent}`,
      background: vars.color.surface,
    },
  ],
  refused: [
    frame,
    {
      border: `${MOVE_OUTLINE_WIDTH} solid ${vars.color.dangerStrong}`,
      background: vars.color.dangerTint,
    },
  ],
});

/** Size of the place: that of a post in the hours, or a whole row out of them. */
export const size = styleVariants({
  slot: { height: `${String(WEEK_EVENT_HEIGHT_PX)}px` },
  row: { top: `${String(WEEK_EVENT_OFFSET_PX)}px`, bottom: `${String(WEEK_EVENT_OFFSET_PX)}px` },
});
