import type { DropSlot } from '../../../utils/weekDrag';
import * as styles from './DropOutline.css';

/** Props of {@link DropOutline}. */
export interface DropOutlineProps {
  /** What the place does with the post held; nothing renders without it, nor for its own place. */
  kind?: DropSlot['kind'];
  /** Distance from the top of the hours, in pixels; without it, the outline fills its row. */
  top?: number;
}

/**
 * Outline of the place of the week under the post held, at the size of the post: dashed when the
 * place takes it, on the danger tint when it has passed; the card held says why, since it covers the
 * place. It is hidden from screen readers, which hear the place in the live region.
 */
export function DropOutline({ kind, top }: DropOutlineProps) {
  if (kind === undefined || kind === 'own') {
    return null;
  }
  const isSlot = top !== undefined;
  return (
    <span
      aria-hidden="true"
      className={`${styles.outline[kind]} ${styles.size[isSlot ? 'slot' : 'row']}`}
      style={isSlot ? { top: `${String(top)}px` } : undefined}
    />
  );
}
