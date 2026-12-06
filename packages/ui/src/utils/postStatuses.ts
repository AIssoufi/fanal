import {
  EVENT_STATUS_LABELS,
  type EventStatus,
  PILL_STATUS_LABELS,
  type PillStatus,
  POST_STATUS_LABELS,
  type PostStatus,
} from '../constants/postStatuses';

/**
 * Tells whether a value is a post state that the design system draws.
 *
 * @param value Any value, such as a status read from the API.
 * @returns `true` for `published`, `scheduled`, `draft` and `failed`.
 */
export function isPostStatus(value: unknown): value is PostStatus {
  return typeof value === 'string' && Object.hasOwn(POST_STATUS_LABELS, value);
}

/**
 * Tells whether a value is a state that a status pill writes: a drawn state of a post, or a
 * state of a review.
 *
 * @param value Any value, such as a status read from the API.
 * @returns `true` for a drawn state, `pending_review` and `changes_requested`.
 */
export function isPillStatus(value: unknown): value is PillStatus {
  return typeof value === 'string' && Object.hasOwn(PILL_STATUS_LABELS, value);
}

/**
 * Tells whether a value is a state of a calendar event: a drawn state of a post, or « À valider ».
 *
 * @param value Any value, such as a status read from the API.
 * @returns `true` for a drawn state and `pending_review`.
 */
export function isEventStatus(value: unknown): value is EventStatus {
  return typeof value === 'string' && Object.hasOwn(EVENT_STATUS_LABELS, value);
}
