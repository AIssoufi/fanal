import { ICON_GRID_SIZE_PX, ICON_STROKE_WIDTH } from './constants';
import { ICON_SHAPES } from './iconShapes';
import type { IconName } from './types';
import { isIconName } from './utils';

/** Props of {@link Icon}. */
export interface IconProps {
  /** Icon to draw. Nothing renders when it is missing or unknown. */
  name?: IconName;
  /**
   * Accessible name, for an icon that carries meaning on its own. Without it, or when blank,
   * the icon is decorative and hidden from assistive technologies: the usual case, since the
   * button or the text around it says what it means.
   */
  label?: string;
  /** Class that sets the size (24 px by default) and the color, which the stroke follows. */
  className?: string;
}

/**
 * Stroke icon of the design system, drawn in `currentColor` so it takes the color of the text
 * around it. Use it inside buttons, toolbars and lists.
 *
 * @example <Icon name="plus" className={styles.buttonIcon} />
 */
export function Icon({ name, label, className }: IconProps) {
  if (!isIconName(name)) {
    return null;
  }

  const accessibleName = label?.trim();
  const isDecorative = !accessibleName;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(ICON_GRID_SIZE_PX)} ${String(ICON_GRID_SIZE_PX)}`}
      width={ICON_GRID_SIZE_PX}
      height={ICON_GRID_SIZE_PX}
      fill="none"
      stroke="currentColor"
      strokeWidth={ICON_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      className={className}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : accessibleName}
      aria-hidden={isDecorative ? true : undefined}
    >
      {ICON_SHAPES[name]}
    </svg>
  );
}
