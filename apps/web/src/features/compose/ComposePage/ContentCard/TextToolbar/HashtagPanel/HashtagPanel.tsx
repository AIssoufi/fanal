import { Button } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import type { KeyboardEvent } from 'react';

import { hashtagsQueryOptions } from '../../../../../../api/hashtags';
import { TOOLBAR_TEXTS } from '../../../../constants/texts';
import { HASHTAG_PANEL_COUNT } from '../constants';
import * as styles from './HashtagPanel.css';

/** Props of {@link HashtagPanel}. */
export interface HashtagPanelProps {
  /** Called with the hashtag chosen, `#` included. */
  onInsert?: (hashtag: string) => void;
  /** Called on Escape, to close the panel. */
  onClose?: () => void;
}

/**
 * Panel of the hashtags of the team, from the Main mockup: the six that the most posts of the
 * workspace use, each with its number of uses, named as it reads (« #artisanat · 24 »), since the
 * spacing of its number would not survive the computing of its name. A click inserts the hashtag
 * in the text. It reads
 * them from the API each time it opens; an empty list or one that cannot be read says so, the
 * latter with « Réessayer ».
 */
export function HashtagPanel({ onInsert, onClose }: HashtagPanelProps) {
  const { data, isError, refetch } = useQuery({
    ...hashtagsQueryOptions(HASHTAG_PANEL_COUNT),
    throwOnError: false,
  });
  const hashtags = data?.items ?? [];
  const showsLoadFailure = isError && !data;
  const showsEmptyList = data !== undefined && hashtags.length === 0;

  /** Closes the panel on Escape. */
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose?.();
    }
  }

  return (
    <div
      role="group"
      aria-label={TOOLBAR_TEXTS.hashtagsLabel}
      aria-busy={data === undefined && !isError}
      className={styles.panel}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.caption}>{TOOLBAR_TEXTS.hashtagsCaption}</span>
      {hashtags.length > 0 && (
        <ul className={styles.hashtags}>
          {hashtags.map(({ tag, uses }) => (
            <li key={tag}>
              <button
                type="button"
                aria-label={`${tag}${TOOLBAR_TEXTS.hashtagUsesSeparator}${String(uses)}`}
                className={styles.hashtag}
                onClick={() => onInsert?.(tag)}
              >
                {tag}
                <span className={styles.uses}>
                  {TOOLBAR_TEXTS.hashtagUsesSeparator}
                  {uses}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {showsEmptyList && <p className={styles.message}>{TOOLBAR_TEXTS.hashtagsEmpty}</p>}
      {showsLoadFailure && (
        <p role="alert" className={styles.message}>
          {TOOLBAR_TEXTS.hashtagsLoadFailed}{' '}
          <Button onClick={() => void refetch()}>{TOOLBAR_TEXTS.retry}</Button>
        </p>
      )}
    </div>
  );
}
