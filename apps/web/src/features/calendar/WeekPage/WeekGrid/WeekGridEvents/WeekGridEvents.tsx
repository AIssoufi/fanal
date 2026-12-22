import { CalendarEvent, type EventMoveState } from '@fanal/ui';

import type { PressParams } from '../../../hooks/usePointerDrag/usePointerDrag';
import { touchHold } from '../../../styles/touchHold.css';
import type { PlacedEntry } from '../../../utils/weekLayout';
import { getPlacementStyle } from '../../../utils/weekLayout';
import * as styles from './WeekGridEvents.css';

/** Posts of a list without them. */
const NO_PLACED: readonly PlacedEntry[] = [];

/** Posts of a week without any move. */
const NO_MOVE_STATES: ReadonlyMap<string, EventMoveState> = new Map();

/** Posts of a week where none is being saved. */
const NO_SAVING: ReadonlySet<string> = new Set();

/** What the drag of the week tells its posts. */
export interface EventDragProps {
  /** Step of the move of each post, by id. */
  moveStates?: ReadonlyMap<string, EventMoveState>;
  /** Ids of the posts being saved, which cannot be dragged. */
  savingIds?: ReadonlySet<string>;
  /** Called when a post, by its id, is pressed; without it, no post can be dragged. */
  onPressPost?: (press: PressParams<string>) => void;
}

/** Props of {@link WeekGridEvents}. */
export interface WeekGridEventsProps extends EventDragProps {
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
 * is detailed, with the short form of `CalendarEvent`, and may be dragged by who may move it. It renders nothing without a post.
 */
export function WeekGridEvents({
  placed = NO_PLACED,
  selectedId,
  onSelect,
  label,
  moveStates = NO_MOVE_STATES,
  savingIds = NO_SAVING,
  onPressPost,
}: WeekGridEventsProps) {
  if (placed.length === 0) {
    return null;
  }
  return (
    <ul aria-label={label} className={styles.events}>
      {placed.map(({ entry, ...placement }) => {
        const isSelected = entry.id === selectedId;
        const moveState = moveStates.get(entry.id);
        // The place left behind keeps its own outline.
        const isOutlined = isSelected && moveState !== 'left';
        return (
          <li key={entry.id} className={styles.eventItem} style={getPlacementStyle(placement)}>
            <button
              type="button"
              aria-pressed={isSelected}
              className={onPressPost ? `${styles.eventButton} ${touchHold}` : styles.eventButton}
              data-post-id={entry.id}
              onPointerDown={(event) => {
                onPressPost?.({ event, item: entry.id });
              }}
              onClick={() => onSelect?.(entry.id)}
            >
              <CalendarEvent
                status={entry.status}
                time={entry.time}
                title={entry.title}
                compact
                movable={onPressPost && entry.canMove && !savingIds.has(entry.id)}
                moveState={moveState}
                className={isOutlined ? `${styles.event} ${styles.selectedEvent}` : styles.event}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
