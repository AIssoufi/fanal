import { Card, CharCounter } from '@fanal/ui';
import { useId } from 'react';

import type { Network } from '../../../../api/types';
import { COMPOSE_TEXTS } from '../../constants/texts';
import { countCharacters } from '../../utils/characterCount';
import { CONTENT_ROWS } from './constants';
import * as styles from './ContentCard.css';

/** Props of {@link ContentCard}. */
export interface ContentCardProps {
  /** Text of the post; empty by default. */
  body?: string;
  /** Called with the new text at each key. */
  onBodyChange?: (body: string) => void;
  /** Networks of the accounts of the post, one counter each; none by default. */
  networks?: readonly Network[];
  /**
   * Whether the text is locked, for a viewer or a post that left the drafts.
   *
   * @default false
   */
  readOnly?: boolean;
}

/**
 * "Contenu" section of the editor, from the Main mockup: one text for every network, and under
 * it a counter per network of the post, which counts as that network does (a link counts 23 on
 * X) and turns red past its limit.
 */
export function ContentCard({
  body = '',
  onBodyChange,
  networks = [],
  readOnly = false,
}: ContentCardProps) {
  const textAreaId = useId();

  return (
    <Card>
      <div className={styles.head}>
        <label htmlFor={textAreaId} className={styles.label}>
          {COMPOSE_TEXTS.contentLabel}
        </label>
        <span className={styles.hint}>{COMPOSE_TEXTS.contentHint}</span>
      </div>
      <div className={styles.editor}>
        <textarea
          id={textAreaId}
          rows={CONTENT_ROWS}
          value={body}
          readOnly={readOnly}
          onChange={(event) => onBodyChange?.(event.target.value)}
          className={styles.textArea}
        />
      </div>
      {networks.length > 0 && (
        <div className={styles.counters}>
          {networks.map((network) => (
            <CharCounter
              key={network}
              network={network}
              count={countCharacters({ text: body, network })}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
