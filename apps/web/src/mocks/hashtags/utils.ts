import { MOCK_DEFAULT_HASHTAG_COUNT, MOCK_MAX_HASHTAG_COUNT } from './constants';

/** Pattern of a limit written as a whole number, without sign. */
const WHOLE_NUMBER = /^\d+$/;

/**
 * Reads the `limit` of a request for hashtags as the API does: a whole number from 1 to 100, 20
 * when missing.
 *
 * @param value The `limit` of the query string, or null without one.
 * @returns The limit, or undefined when it is out of range or not a number.
 * @example
 * readMockHashtagLimit('6'); // 6
 * readMockHashtagLimit(null); // 20
 * readMockHashtagLimit('0'); // undefined
 */
export function readMockHashtagLimit(value: string | null): number | undefined {
  if (value === null) {
    return MOCK_DEFAULT_HASHTAG_COUNT;
  }
  if (!WHOLE_NUMBER.test(value)) {
    return undefined;
  }
  const limit = Number(value);
  const isInRange = limit >= 1 && limit <= MOCK_MAX_HASHTAG_COUNT;
  return isInRange ? limit : undefined;
}
