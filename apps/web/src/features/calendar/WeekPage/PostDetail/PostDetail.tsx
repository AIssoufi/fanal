import { Button, NetworkBadge, NETWORKS, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';

import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarEntry } from '../../types';
import { formatEntryMoment } from '../../utils/entries';
import { EDIT_CLASS_NAME } from './constants';
import * as styles from './PostDetail.css';

/** Props of {@link PostDetail}. */
export interface PostDetailProps {
  /** The post detailed; a week without a post says so. */
  entry?: CalendarEntry;
  /** Name of its author; none for a post whose author left. */
  author?: string;
  /** Its text; empty by default. */
  text?: string;
  /**
   * Whether the user may change it, and gets « Modifier ».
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
 * editor, « Voir l’aperçu » and « Dupliquer ». A week without a post says so, once its posts are
 * read.
 */
export function PostDetail({
  entry,
  author,
  text = '',
  canEdit = false,
  canDuplicate = false,
  isDuplicating = false,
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
  const hasAuthor = author !== undefined && author.trim() !== '';
  const hasText = text.trim() !== '';
  return (
    <aside aria-labelledby={titleId} className={styles.detail}>
      <div className={styles.top}>
        <StatusPill status={entry.status} />
        {hasAuthor && <span className={styles.author}>{`${CALENDAR_TEXTS.by} ${author}`}</span>}
      </div>
      <h2 id={titleId} className={styles.title}>
        {entry.title}
      </h2>
      <p className={styles.when}>{formatEntryMoment(entry)}</p>
      {entry.networks.length > 0 && (
        <ul className={styles.networks}>
          {entry.networks.map((network) => (
            <li key={network} className={styles.network}>
              <NetworkBadge network={network} size="sm" />
              {NETWORKS[network].name}
            </li>
          ))}
        </ul>
      )}
      {hasText && <p className={styles.text}>{text}</p>}
      <div className={styles.actions}>
        {canEdit && (
          <Link to="/publier/$postId" params={{ postId: entry.id }} className={EDIT_CLASS_NAME}>
            {CALENDAR_TEXTS.edit}
          </Link>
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
