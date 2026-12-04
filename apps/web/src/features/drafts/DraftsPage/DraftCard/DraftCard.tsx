import { Button, buttonRecipe, NetworkBadge, StatusPill } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import type { PostResponse } from '../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../constants/locale';
import { DRAFTS_TEXTS } from '../../constants/texts';
import { formatChangedAgo, formatPlannedDate } from '../../utils/dates';
import {
  draftTitleOf,
  formatChange,
  formatNetworkNames,
  formatThreadBadge,
  networksOf,
  threadSizeOf,
} from '../../utils/labels';
import * as styles from './DraftCard.css';

/** Class of the "Reprendre" link, drawn as the primary button of the mockup. */
const RESUME_CLASS_NAME = buttonRecipe({ variant: 'primary' });

/** Props of {@link DraftCard}. */
export interface DraftCardProps {
  /** Draft to show, as `GET /posts` answers it. Without one, the card renders nothing. */
  draft?: PostResponse;
  /**
   * Time zone of the user, which the planned date follows.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /** Time of the display, which tells how long ago the draft changed; the time of the render by default. */
  now?: Date;
  /**
   * Whether the user may change the draft: viewers see neither "Reprendre" nor "Supprimer".
   *
   * @default true
   */
  canEdit?: boolean;
  /** Asks to delete the draft, which opens its confirmation. */
  onDelete?: (draft: PostResponse) => void;
}

/**
 * One draft of the Drafts screen, from the Drafts mockup, on a dashed border: its title, with the
 * size of its thread and « Modifications demandées » for a post that a review sent back, its text on two lines, its networks, when it changed and who wrote it, its
 * planned date, then "Reprendre", which opens the editor, and "Supprimer".
 */
export function DraftCard({
  draft,
  timeZone = DEFAULT_TIME_ZONE,
  now = new Date(),
  canEdit = true,
  onDelete,
}: DraftCardProps) {
  if (!draft) {
    return null;
  }
  const threadSize = threadSizeOf(draft);
  const networks = networksOf(draft);
  const change = formatChange({
    changedAgo: formatChangedAgo({ value: draft.updated_at, now }),
    authorName: draft.author?.name,
  });
  const planned = formatPlannedDate({ value: draft.scheduled_at, timeZone, now });

  return (
    <li className={styles.card}>
      <div className={styles.content}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{draftTitleOf(draft)}</h2>
          {threadSize > 0 && <span className={styles.badge}>{formatThreadBadge(threadSize)}</span>}
          {draft.status === 'changes_requested' && <StatusPill status="changes_requested" />}
        </div>
        {draft.body && <p className={styles.excerpt}>{draft.body}</p>}
        <div className={styles.meta}>
          {networks.length > 0 && (
            <>
              <span className={styles.badges}>
                {networks.map((network) => (
                  <NetworkBadge key={network} network={network} size="xs" />
                ))}
              </span>
              <span>{formatNetworkNames(draft)}</span>
            </>
          )}
          {change && <span>{change}</span>}
        </div>
      </div>
      <div className={styles.planned}>
        <span className={styles.plannedLabel}>{DRAFTS_TEXTS.plannedLabel}</span>
        <span className={styles.plannedDate}>{planned ?? DRAFTS_TEXTS.noDate}</span>
      </div>
      {canEdit && (
        <div className={styles.actions}>
          <Link to="/publier/$postId" params={{ postId: draft.id }} className={RESUME_CLASS_NAME}>
            {DRAFTS_TEXTS.resume}
          </Link>
          <Button onClick={() => onDelete?.(draft)}>{DRAFTS_TEXTS.delete}</Button>
        </div>
      )}
    </li>
  );
}
