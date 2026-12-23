import { Button, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { type Ref, useId } from 'react';

import { NetworkList } from '../../../../components/NetworkList/NetworkList';
import { nameMemberInSentence } from '../../../../utils/names';
import { MOVE_TEXTS } from '../../constants/moveTexts';
import { CALENDAR_TEXTS } from '../../constants/texts';
import { UNSCHEDULE_TEXTS } from '../../constants/unscheduleTexts';
import type { CalendarEntry } from '../../types';
import { formatEntryMoment } from '../../utils/entries';
import { EDIT_CLASS_NAME } from './constants';
import * as styles from './PostDetail.css';

/** Props of {@link PostDetail}. */
export interface PostDetailProps {
  /** The post detailed; a week without a post says so. */
  entry?: CalendarEntry;
  /** Name of its author; « un ancien membre » without it, once they deleted their account. */
  author?: string;
  /** Its text; empty by default. */
  text?: string;
  /**
   * Whether the user may change it, and gets « Modifier », unless `moveRefusal` says why the post
   * does not move.
   *
   * @default false
   */
  canEdit?: boolean;
  /**
   * Whether the user may copy it into a new draft, and gets « Dupliquer ».
   *
   * @default false
   */
  canDuplicate?: boolean;
  /**
   * Whether its copy is being saved: « Dupliquer » waits.
   *
   * @default false
   */
  isDuplicating?: boolean;
  /** Called by « Déplacer », which a post that the user may move has. */
  onMove?: () => void;
  /** Ref of « Déplacer », which takes the focus back after a move. */
  moveRef?: Ref<HTMLButtonElement>;
  /**
   * Why the user may not move the post, above the buttons, with « Annuler la programmation » in
   * place of « Modifier »; neither shows without it.
   */
  moveRefusal?: string;
  /** Called by « Annuler la programmation ». */
  onUnschedule?: () => void;
  /** Called by « Voir l’aperçu ». */
  onPreview?: () => void;
  /** Called by « Dupliquer ». */
  onDuplicate?: () => void;
  /**
   * Whether the posts of the week are loading: without a post, the detail waits, busy, rather
   * than tell that the week has none.
   *
   * @default false
   */
  isUpdating?: boolean;
}

/**
 * Detail of the post picked in the week, from the CalendarWeek mockup: its state and its author,
 * its title, its moment, its networks and its text, then « Modifier », which opens it in the
 * editor, « Déplacer », « Voir l’aperçu » and « Dupliquer ». For an approved post that its reader
 * may not move, the reason comes above the buttons, and « Annuler la programmation » takes the
 * place of « Modifier », since the editor opens that post read-only. A week without a post says
 * so, once its posts are read.
 */
export function PostDetail({
  entry,
  author,
  text = '',
  canEdit = false,
  canDuplicate = false,
  isDuplicating = false,
  onMove,
  moveRef,
  moveRefusal = '',
  onUnschedule,
  onPreview,
  onDuplicate,
  isUpdating = false,
}: PostDetailProps) {
  const titleId = useId();
  if (!entry) {
    return (
      <aside aria-busy={isUpdating} className={styles.detail}>
        {!isUpdating && <p className={styles.empty}>{CALENDAR_TEXTS.noPostThisWeek}</p>}
      </aside>
    );
  }
  const hasText = text.trim() !== '';
  const hasRefusal = moveRefusal !== '';
  return (
    <aside aria-labelledby={titleId} className={styles.detail}>
      <div className={styles.top}>
        <StatusPill status={entry.status} />
        <span className={styles.author}>
          {`${CALENDAR_TEXTS.by} ${nameMemberInSentence(author)}`}
        </span>
      </div>
      <h2 id={titleId} className={styles.title}>
        {entry.title}
      </h2>
      <p className={styles.when}>{formatEntryMoment(entry)}</p>
      <NetworkList networks={entry.networks} />
      {hasText && <p className={styles.text}>{text}</p>}
      {hasRefusal && <p className={styles.refusal}>{moveRefusal}</p>}
      <div className={styles.actions}>
        {hasRefusal && (
          <Button onClick={() => onUnschedule?.()}>{UNSCHEDULE_TEXTS.unschedule}</Button>
        )}
        {canEdit && !hasRefusal && (
          <Link to="/publier/$postId" params={{ postId: entry.id }} className={EDIT_CLASS_NAME}>
            {CALENDAR_TEXTS.edit}
          </Link>
        )}
        {entry.canMove === true && (
          <Button ref={moveRef} onClick={() => onMove?.()}>
            {MOVE_TEXTS.move}
          </Button>
        )}
        <Button onClick={() => onPreview?.()}>{CALENDAR_TEXTS.preview}</Button>
        {canDuplicate && (
          <Button disabled={isDuplicating} onClick={() => onDuplicate?.()}>
            {CALENDAR_TEXTS.duplicate}
          </Button>
        )}
      </div>
    </aside>
  );
}
