import { Card, CharCounter } from '@fanal/ui';
import { useId, useRef } from 'react';

import type { Network } from '../../../../api/types';
import { COMPOSE_TEXTS } from '../../constants/texts';
import { countCharacters } from '../../utils/characterCount';
import { CONTENT_ROWS } from './constants';
import { FieldError } from '../FieldError/FieldError';
import * as styles from './ContentCard.css';
import { useTextInsertion } from './hooks/useTextInsertion/useTextInsertion';
import { TextToolbar } from './TextToolbar/TextToolbar';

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
  /** Id of the text area; a generated one by default. */
  id?: string;
  /** What the text lacks, such as "Écrivez le texte de la publication.", under the editor. */
  error?: string;
}

/**
 * "Contenu" section of the editor, from the Main mockup: the toolbar of the text, which inserts
 * emojis and links at the cursor, one text for every network, and under it a counter per network
 * of the post, which counts as that network does (a link counts 23 on X) and turns red past its
 * limit. An error under the editor tells what the text lacks to go out. A locked text shows no
 * toolbar.
 */
export function ContentCard({
  body = '',
  onBodyChange,
  networks = [],
  readOnly = false,
  id,
  error,
}: ContentCardProps) {
  const generatedId = useId();
  const errorId = useId();
  const textAreaId = id ?? generatedId;
  const isInvalid = error !== undefined && error.trim() !== '';
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const insert = useTextInsertion({ textAreaRef, body, onBodyChange });

  return (
    <Card>
      <div className={styles.head}>
        <label htmlFor={textAreaId} className={styles.label}>
          {COMPOSE_TEXTS.contentLabel}
        </label>
        <span className={styles.hint}>{COMPOSE_TEXTS.contentHint}</span>
      </div>
      <div className={isInvalid ? styles.editorInvalid : styles.editor}>
        {!readOnly && <TextToolbar onInsert={insert} />}
        <textarea
          ref={textAreaRef}
          id={textAreaId}
          rows={CONTENT_ROWS}
          value={body}
          readOnly={readOnly}
          aria-invalid={isInvalid ? true : undefined}
          aria-describedby={isInvalid ? errorId : undefined}
          onChange={(event) => onBodyChange?.(event.target.value)}
          className={styles.textArea}
        />
      </div>
      <FieldError id={errorId} message={error} />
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
