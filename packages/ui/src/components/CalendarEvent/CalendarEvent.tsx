import type { Network } from '../../constants/networks';
import type { EventStatus } from '../../constants/postStatuses';
import { META_SEPARATOR } from '../../constants/separators';
import { visuallyHidden } from '../../styles/visuallyHidden.css';
import { joinClassNames } from '../../utils/classNames';
import { getUniqueNetworks } from '../../utils/networks';
import { isEventStatus } from '../../utils/postStatuses';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import { Spinner } from '../Spinner/Spinner';
import * as styles from './CalendarEvent.css';
import { EVENT_SAVING_LABEL } from './constants';
import { Grip } from './Grip/Grip';
import type { EventMoveState } from './types';
import { formatEventMeta, getEventStateLabel } from './utils';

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
  /**
   * Whether the user may drag the event to another date: it then shows its grip and the `grab`
   * cursor under a mouse, and its grip while the link or the button around it has the keyboard
   * focus.
   *
   * @default false
   */
  movable?: boolean;
  /**
   * Step of its move to another date: `lifted` for the event held under the pointer, `left` for
   * the place it leaves meanwhile, `saving` while its new date is being saved, `moved` once saved.
   * None by default; an unknown step changes nothing.
   */
  moveState?: EventMoveState;
  /** Class added to the event, to place it in its calendar cell. */
  className?: string;
}

/**
 * A post in a calendar cell, the event form of the StatusPill of the design system: its time and
 * state, its title, then a labelled badge per network, since the cell has no room for their names.
 * The compact form, for the hours of a week, keeps the time and the title, and leaves the state to
 * its colors and to screen readers.
 *
 * It draws the steps of a move to another date too, from the design package of 22 December 2026; the
 * gesture itself belongs to the calendar that shows it.
 */
export function CalendarEvent({
  status,
  time,
  title,
  networks = [],
  compact = false,
  movable = false,
  moveState,
  className,
}: CalendarEventProps) {
  if (!isEventStatus(status)) {
    return null;
  }
  const isLeft = moveState === 'left';
  const isSaving = moveState === 'saving';
  const isLifted = moveState === 'lifted';
  const hasGrip = movable && !isLeft && !isSaving && !isLifted;
  const isShort = compact || isLeft;
  const uniqueNetworks = isShort ? [] : getUniqueNetworks(networks);
  const hasNetworks = uniqueNetworks.length > 0;
  const hasTitle = typeof title === 'string' && title.trim() !== '';
  const hasTime = typeof time === 'string' && time.trim() !== '';
  const metaClassName = joinClassNames([styles.metaRecipe({ status }), styles.leftText]);
  const stateLabel = getEventStateLabel({ status, moveState });
  const meta = compact ? (
    <span className={metaClassName}>
      {hasTime && time.trim()}
      <span className={visuallyHidden}>
        {hasTime ? `${META_SEPARATOR}${stateLabel}` : stateLabel}
      </span>
    </span>
  ) : (
    <span className={metaClassName}>{formatEventMeta({ time, status, moveState })}</span>
  );

  return (
    <div
      className={joinClassNames([
        styles.eventRecipe({ status, compact }),
        hasGrip ? styles.movable : undefined,
        moveState ? styles.moveStates[moveState] : undefined,
        className,
      ])}
    >
      {hasGrip && <Grip className={styles.grip} />}
      {isSaving ? (
        <span className={styles.savingFrame}>
          <span aria-hidden="true" className={styles.savedMeta}>
            {meta}
          </span>
          <span className={joinClassNames([metaClassName, styles.savingMeta])}>
            <Spinner className={styles.savingMark} />
            <span className={styles.savingText}>{EVENT_SAVING_LABEL}</span>
          </span>
        </span>
      ) : (
        meta
      )}
      {hasTitle && (
        <span
          className={joinClassNames([
            styles.title,
            styles.leftText,
            compact ? styles.compactTitle : undefined,
          ])}
        >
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
