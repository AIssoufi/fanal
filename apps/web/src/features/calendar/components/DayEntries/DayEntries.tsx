import { Button, type EventMoveState, IconButton } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { MOVE_TEXTS } from '../../constants/moveTexts';
import type { PressParams } from '../../hooks/usePointerDrag/usePointerDrag';
import { touchHold } from '../../styles/touchHold.css';
import type { CalendarEntry } from '../../types';
import { getMoveLabel } from '../../utils/moveSentences';
import * as styles from './DayEntries.css';
import { DayEntryContent } from './DayEntryContent/DayEntryContent';

/** Props of {@link DayEntries}. */
export interface DayEntriesProps {
  /** Posts of the day, the earliest first; nothing renders without them. */
  entries?: readonly CalendarEntry[];
  /**
   * Called with the id of a post by its « Déplacer », which only the posts that the user may move
   * have; no post has it without this function.
   */
  onMove?: (postId: string) => void;
  /**
   * Look of « Déplacer »: its text on a tablet, its icon alone on a phone.
   *
   * @default 'icon'
   */
  moveButton?: 'text' | 'icon';
  /** Step of the move of each post that has one, by id. */
  moveStates?: ReadonlyMap<string, EventMoveState>;
  /** Ids of the posts being saved, which can be neither held nor moved again. */
  savingIds?: ReadonlySet<string>;
  /** Called when a post, by its id, is pressed; without it, no post can be dragged. */
  onPressPost?: (press: PressParams<string>) => void;
}

/** Steps of posts without any move. */
const NO_MOVE_STATES: ReadonlyMap<string, EventMoveState> = new Map();

/** Posts of a day where none is being saved. */
const NO_SAVING: ReadonlySet<string> = new Set();

/**
 * The posts of a day chosen on a tablet or a phone, from the TabletCalendar and MobileCalendar
 * mockups: each one a link to its week, where it shows in detail, with its time, its title, its
 * state and its networks, « Programmée · LinkedIn », in the colors of its state. « Déplacer » sits
 * beside the link of a post that the user may move, and names it. A post may be dragged to another
 * day too: the place it leaves, meanwhile, has no « Déplacer ».
 */
export function DayEntries({
  entries = [],
  onMove,
  moveButton = 'icon',
  moveStates = NO_MOVE_STATES,
  savingIds = NO_SAVING,
  onPressPost,
}: DayEntriesProps) {
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul className={styles.list}>
      {entries.map((entry) => {
        const moveState = moveStates.get(entry.id);
        const isFree = moveState !== 'left' && !savingIds.has(entry.id);
        const canMove = entry.canMove === true && isFree;
        const linkClassNames = [
          styles.link,
          onPressPost ? touchHold : undefined,
          onPressPost && canMove ? styles.movableLink : undefined,
        ];
        return (
          <li
            key={entry.id}
            data-post-card
            className={styles.entryRecipe({ status: entry.status, moveState })}
          >
            <Link
              to="/calendrier"
              search={{ vue: 'semaine', jour: entry.date, publication: entry.id }}
              className={linkClassNames.filter(Boolean).join(' ')}
              data-post-id={entry.id}
              onPointerDown={(event) => {
                onPressPost?.({ event, item: entry.id });
              }}
            >
              <DayEntryContent entry={entry} moveState={moveState} />
            </Link>
            {onMove && canMove && (
              <MoveButton
                title={entry.title}
                look={moveButton}
                onClick={() => {
                  onMove(entry.id);
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Props of {@link MoveButton}. */
interface MoveButtonProps {
  /** Title of the post, which names the button. */
  title: string;
  /** Its text, or its icon alone. */
  look: 'text' | 'icon';
  /** Opens « Déplacer la publication ». */
  onClick: () => void;
}

/** « Déplacer » of a post, named after it: « Déplacer « Portrait de verrier » ». */
function MoveButton({ title, look, onClick }: MoveButtonProps) {
  const label = getMoveLabel(title);
  if (look === 'text') {
    return (
      <Button aria-label={label} className={styles.move} onClick={onClick}>
        {MOVE_TEXTS.move}
      </Button>
    );
  }
  return (
    <IconButton
      variant="outlined"
      icon="move"
      label={label}
      className={styles.move}
      onClick={onClick}
    />
  );
}
