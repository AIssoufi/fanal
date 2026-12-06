import { CalendarEvent } from '@fanal/ui';

import type { PlacedEntry } from '../../../utils/weekLayout';
import { getPlacementStyle } from '../../../utils/weekLayout';
import * as styles from './WeekGridEvents.css';

/** Posts of a list without them. */
const NO_PLACED: readonly PlacedEntry[] = [];

/** Props of {@link WeekGridEvents}. */
export interface WeekGridEventsProps {
  /** Posts and their places, from the top of their box; none by default. */
  placed?: readonly PlacedEntry[];
  /** Id of the post detailed, outlined and pressed. */
  selectedId?: string;
  /** Called with the id of the post that the user picks. */
  onSelect?: (id: string) => void;
  /** Name of the list for assistive technologies, « Avant 8 h »; none for the hours. */
  label?: string;
}

/**
 * Posts of a day of the week, each at its place in the box that holds the list: the hours of the
 * day, or a row out of them. Each post is a button that details it, pressed and outlined while it
 * is detailed, with the short form of `CalendarEvent`. It renders nothing without a post.
 */
export function WeekGridEvents({
  placed = NO_PLACED,
  selectedId,
  onSelect,
  label,
}: WeekGridEventsProps) {
  if (placed.length === 0) {
    return null;
  }
  return (
    <ul aria-label={label} className={styles.events}>
      {placed.map(({ entry, ...placement }) => {
        const isSelected = entry.id === selectedId;
        return (
          <li key={entry.id} className={styles.eventItem} style={getPlacementStyle(placement)}>
            <button
              type="button"
              aria-pressed={isSelected}
              className={styles.eventButton}
              onClick={() => onSelect?.(entry.id)}
            >
              <CalendarEvent
                status={entry.status}
                time={entry.time}
                title={entry.title}
                compact
                className={isSelected ? `${styles.event} ${styles.selectedEvent}` : styles.event}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
