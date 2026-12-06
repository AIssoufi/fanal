import { EVENT_STATUS_LABELS, type EventStatus } from '../../constants/postStatuses';
import { META_SEPARATOR } from '../../constants/separators';

/** Parameters of {@link formatEventMeta}. */
export interface FormatEventMetaParams {
  /**
   * Time of publication, already formatted, such as "09:30". A blank or non-text value is left
   * out.
   */
  time?: unknown;
  /** State of the post. */
  status: EventStatus;
}

/**
 * Writes the first line of a calendar event: its time, then its state in full.
 *
 * @param params The time and the state of the post.
 * @returns The meta line, or the state alone when the time is missing.
 * @example
 * formatEventMeta({ time: '09:30', status: 'published' }); // '09:30 · Publiée'
 */
export function formatEventMeta({ time, status }: FormatEventMetaParams): string {
  const label = EVENT_STATUS_LABELS[status];
  const hasTime = typeof time === 'string' && time.trim() !== '';
  return hasTime ? `${time.trim()}${META_SEPARATOR}${label}` : label;
}
