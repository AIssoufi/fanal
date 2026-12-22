import { GRIP_DOT_RADIUS, GRIP_DOTS, GRIP_SIZE } from './constants';

/** Props of {@link Grip}. */
export interface GripProps {
  /** Class added to the grip, to place it. */
  className?: string;
}

/**
 * Six dots that tell that an event can be dragged. The grip is decorative: it takes no focus and
 * screen readers skip it, since « Déplacer » is their way to move a post.
 */
export function Grip({ className }: GripProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width={GRIP_SIZE.width}
      height={GRIP_SIZE.height}
      viewBox={`0 0 ${String(GRIP_SIZE.width)} ${String(GRIP_SIZE.height)}`}
      fill="currentColor"
    >
      {GRIP_DOTS.map(({ x, y }) => (
        <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r={GRIP_DOT_RADIUS} />
      ))}
    </svg>
  );
}
