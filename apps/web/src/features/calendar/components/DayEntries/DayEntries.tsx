import { Button, IconButton } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { MOVE_TEXTS } from '../../constants/moveTexts';
import type { CalendarEntry } from '../../types';
import { getMoveLabel } from '../../utils/moveSentences';
import { formatSelectedDayMeta } from '../../utils/selectedDay';
import * as styles from './DayEntries.css';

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
}

/**
 * The posts of a day chosen on a tablet or a phone, from the TabletCalendar and MobileCalendar
 * mockups: each one a link to its week, where it shows in detail, with its time, its title, its
 * state and its networks, « Programmée · LinkedIn », in the colors of its state. « Déplacer » sits
 * beside the link of a post that the user may move, and names it.
 */
export function DayEntries({ entries = [], onMove, moveButton = 'icon' }: DayEntriesProps) {
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul className={styles.list}>
      {entries.map((entry) => (
        <li key={entry.id} className={styles.entryRecipe({ status: entry.status })}>
          <Link
            to="/calendrier"
            search={{ vue: 'semaine', jour: entry.date, publication: entry.id }}
            className={styles.link}
          >
            <span className={styles.timeRecipe({ status: entry.status })}>{entry.time}</span>
            <span className={styles.texts}>
              <span className={styles.title}>{entry.title}</span>
              <span className={styles.metaRecipe({ status: entry.status })}>
                {formatSelectedDayMeta(entry)}
              </span>
            </span>
          </Link>
          {onMove && entry.canMove === true && (
            <MoveButton
              title={entry.title}
              look={moveButton}
              onClick={() => {
                onMove(entry.id);
              }}
            />
          )}
        </li>
      ))}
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
