/**
 * Tells whether a count can be shown next to a navigation item: a whole number, zero included.
 *
 * @param count Any value, such as a number of drafts read from the API.
 * @returns `true` for an integer from 0 up; `false` for a negative, decimal or non-number value.
 */
export function isDisplayableCount(count: unknown): count is number {
  return typeof count === 'number' && Number.isInteger(count) && count >= 0;
}
