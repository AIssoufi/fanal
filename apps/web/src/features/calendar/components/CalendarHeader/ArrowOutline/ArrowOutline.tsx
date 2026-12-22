import * as styles from './ArrowOutline.css';
import { OUTLINE_LENGTH, OUTLINE_RADIUS_PX, OUTLINE_SIZE_PX, OUTLINE_STROKE_PX } from './constants';

/** Room between the edge of the drawing and its outline, half of its thickness. */
const INSET_PX = OUTLINE_STROKE_PX / 2;

/** Side of the outline itself. */
const SIDE_PX = OUTLINE_SIZE_PX - OUTLINE_STROKE_PX;

/** Outline of an arrow that fills while a post is held over it, until the page turns. */
export function ArrowOutline() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={styles.outline}
      width={OUTLINE_SIZE_PX}
      height={OUTLINE_SIZE_PX}
      viewBox={`0 0 ${String(OUTLINE_SIZE_PX)} ${String(OUTLINE_SIZE_PX)}`}
      fill="none"
      strokeWidth={OUTLINE_STROKE_PX}
    >
      <rect
        x={INSET_PX}
        y={INSET_PX}
        width={SIDE_PX}
        height={SIDE_PX}
        rx={OUTLINE_RADIUS_PX}
        pathLength={OUTLINE_LENGTH}
      />
    </svg>
  );
}
