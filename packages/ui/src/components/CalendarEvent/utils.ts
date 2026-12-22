import { EVENT_STATUS_LABELS, type EventStatus } from '../../constants/postStatuses';
import { META_SEPARATOR } from '../../constants/separators';
import { EVENT_LEFT_LABEL } from './constants';
import type { EventMoveState } from './types';

/** Parameters of {@link getEventStateLabel}. */
export interface GetEventStateLabelParams {
  /** State of the post. */
  status: EventStatus;
  /** Step of its move to another date, if any. */
  moveState?: EventMoveState;
}

/**
 * Names the state of an event: that of its post, or « Déplacement » for the place that a held
 * event leaves.
 *
 * @param params The state of the post and the step of its move.
 * @returns « Programmée », or « Déplacement ».
 */
export function getEventStateLabel({ status, moveState }: GetEventStateLabelParams): string {
  return moveState === 'left' ? EVENT_LEFT_LABEL : EVENT_STATUS_LABELS[status];
}

/** Parameters of {@link formatEventMeta}. */
export interface FormatEventMetaParams extends GetEventStateLabelParams {
  /**
   * Time of publication, already formatted, such as "09:30". A blank or non-text value is left
   * out.
   */
  time?: unknown;
}

/**
 * Writes the first line of a calendar event: its time, then its state in full.
 *
 * @param params The time and the state of the post, and the step of its move.
 * @returns The meta line, or the state alone when the time is missing.
 * @example
 * formatEventMeta({ time: '09:30', status: 'published' }); // '09:30 · Publiée'
 */
export function formatEventMeta({ time, status, moveState }: FormatEventMetaParams): string {
  const label = getEventStateLabel({ status, moveState });
  const hasTime = typeof time === 'string' && time.trim() !== '';
  return hasTime ? `${time.trim()}${META_SEPARATOR}${label}` : label;
}
