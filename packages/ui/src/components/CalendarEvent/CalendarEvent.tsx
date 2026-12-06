import type { Network } from '../../constants/networks';
import { EVENT_STATUS_LABELS, type EventStatus } from '../../constants/postStatuses';
import { META_SEPARATOR } from '../../constants/separators';
import { visuallyHidden } from '../../styles/visuallyHidden.css';
import { joinClassNames } from '../../utils/classNames';
import { getUniqueNetworks } from '../../utils/networks';
import { isEventStatus } from '../../utils/postStatuses';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import * as styles from './CalendarEvent.css';
import { formatEventMeta } from './utils';

/** Props of {@link CalendarEvent}. */
export interface CalendarEventProps {
  /**
   * State of the post: a drawn state, or « À valider » for a post that waits for its review. An
   * unknown state, such as one the design system does not draw, renders nothing.
   */
  status?: EventStatus;
  /** Time of publication, already formatted in the user's time zone, such as "09:30". */
  time?: string;
  /** Title of the post. */
  title?: string;
  /** Networks the post goes to. Unknown and repeated networks are left out. */
  networks?: readonly Network[];
  /**
   * Whether the event takes the short form of the week of the CalendarWeek mockup: its time alone,
   * its state for screen readers only, its title on one line, cut by an ellipsis, and no badges.
   *
   * @default false
   */
  compact?: boolean;
  /** Class added to the event, to place it in its calendar cell. */
  className?: string;
}

/**
 * A post in a calendar cell, the event form of the StatusPill of the design system: its time and
 * state, its title, then a labelled badge per network, since the cell has no room for their names.
 * The compact form, for the hours of a week, keeps the time and the title, and leaves the state to
 * its colors and to screen readers.
 */
export function CalendarEvent({
  status,
  time,
  title,
  networks = [],
  compact = false,
  className,
}: CalendarEventProps) {
  if (!isEventStatus(status)) {
    return null;
  }
  const uniqueNetworks = compact ? [] : getUniqueNetworks(networks);
  const hasNetworks = uniqueNetworks.length > 0;
  const hasTitle = typeof title === 'string' && title.trim() !== '';
  const hasTime = typeof time === 'string' && time.trim() !== '';

  return (
    <div className={joinClassNames([styles.eventRecipe({ status, compact }), className])}>
      {compact ? (
        <span className={styles.metaRecipe({ status })}>
          {hasTime && time.trim()}
          <span className={visuallyHidden}>
            {hasTime
              ? `${META_SEPARATOR}${EVENT_STATUS_LABELS[status]}`
              : EVENT_STATUS_LABELS[status]}
          </span>
        </span>
      ) : (
        <span className={styles.metaRecipe({ status })}>{formatEventMeta({ time, status })}</span>
      )}
      {hasTitle && (
        <span className={compact ? `${styles.title} ${styles.compactTitle}` : styles.title}>
          {title}
        </span>
      )}
      {hasNetworks && (
        <span className={styles.networks}>
          {uniqueNetworks.map((network) => (
            <NetworkBadge key={network} network={network} size="xs" labelled />
          ))}
        </span>
      )}
    </div>
  );
}
