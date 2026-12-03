import { ICON_SHAPES } from './iconShapes';
import type { IconName } from './types';

/** Names of every design system icon, in alphabetical order. */
export const ICON_NAMES = Object.keys(ICON_SHAPES) as IconName[];

/**
 * Tells whether a value names a design system icon. Guards against names that only exist at
 * runtime, such as a value read from data or an inherited key like `toString`.
 *
 * @param value Any value.
 * @returns `true` when the value is one of {@link ICON_NAMES}.
 */
export function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && Object.hasOwn(ICON_SHAPES, value);
}
