import type { Network } from '../../constants/networks';
import type { PostStatus } from '../../constants/postStatuses';
import { joinClassNames } from '../../utils/classNames';
import { getUniqueNetworks } from '../../utils/networks';
import { isPostStatus } from '../../utils/postStatuses';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import * as styles from './CalendarEvent.css';
import { formatEventMeta } from './utils';

/** Props of {@link CalendarEvent}. */
export interface CalendarEventProps {
  /**
   * State of the post. An unknown state, such as one the design system does not draw, renders
   * nothing.
   */
  status?: PostStatus;
  /** Time of publication, already formatted in the user's time zone, such as "09:30". */
  time?: string;
  /** Title of the post. */
  title?: string;
  /** Networks the post goes to. Unknown and repeated networks are left out. */
  networks?: readonly Network[];
  /** Class added to the event, to place it in its calendar cell. */
  className?: string;
}

/**
 * A post in a calendar cell, the event form of the StatusPill of the design system: its time and
 * state, its title, then a labelled badge per network, since the cell has no room for their names.
 */
export function CalendarEvent({
  status,
  time,
  title,
  networks = [],
  className,
}: CalendarEventProps) {
  if (!isPostStatus(status)) {
    return null;
  }
  const uniqueNetworks = getUniqueNetworks(networks);
  const hasNetworks = uniqueNetworks.length > 0;
  const hasTitle = typeof title === 'string' && title.trim() !== '';

  return (
    <div className={joinClassNames([styles.eventRecipe({ status }), className])}>
      <span className={styles.metaRecipe({ status })}>{formatEventMeta({ time, status })}</span>
      {hasTitle && <span className={styles.title}>{title}</span>}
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
