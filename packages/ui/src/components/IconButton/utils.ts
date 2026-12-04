import type { AriaAttributes } from 'react';

/**
 * Tells whether an `aria-disabled` value marks an element as unavailable: `true` or `"true"`.
 *
 * @param value Value of the `aria-disabled` attribute, missing when the element is available.
 * @returns Whether the element is unavailable.
 * @example
 * isAriaDisabled('true'); // true
 * isAriaDisabled(false); // false
 */
export function isAriaDisabled(value: AriaAttributes['aria-disabled']): boolean {
  return value === true || value === 'true';
}
