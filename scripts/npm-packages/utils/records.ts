/**
 * Tells whether a value is a plain object, whose fields can be read.
 *
 * @param value - Any value, such as parsed JSON.
 * @returns `true` for an object that is neither `null` nor an array.
 * @example isRecord({ versions: {} }) // true
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
