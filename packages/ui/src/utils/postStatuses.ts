import { POST_STATUS_LABELS, type PostStatus } from '../constants/postStatuses';

/**
 * Tells whether a value is a post state that the design system draws.
 *
 * @param value Any value, such as a status read from the API.
 * @returns `true` for `published`, `scheduled` and `draft`.
 */
export function isPostStatus(value: unknown): value is PostStatus {
  return typeof value === 'string' && Object.hasOwn(POST_STATUS_LABELS, value);
}
