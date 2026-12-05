import { Button, CharMeter, NETWORKS } from '@fanal/ui';
import { useId } from 'react';

import { THREAD_TEXTS } from '../../../constants/texts';
import { MAIN_MESSAGE_INDEX, THREAD_NETWORK } from '../../../constants/thread';
import type { NetworkSignatures } from '../../../types';
import { countSignedCharacters } from '../../../utils/signature';
import { getMessageLabel } from '../../../utils/thread';
import { ThreadRail } from '../../ThreadRail/ThreadRail';
import { THREAD_MESSAGE_ROWS } from '../constants';
import * as styles from './ThreadMessageField.css';

/** Props of {@link ThreadMessageField}. */
export interface ThreadMessageFieldProps {
  /**
   * Rank of the message, 0 for the text of the post, which cannot be removed.
   *
   * @default 0
   */
  index?: number;
  /**
   * Messages of the thread, which tells whether this one is the last.
   *
   * @default 1
   */
  total?: number;
  /** Text of the message. */
  text?: string;
  /** Signatures of the chosen accounts, by network: the first message counts those of X. */
  signatures?: NetworkSignatures;
  /** Id of the text area; a generated one without it. */
  textId?: string;
  /** Id of "Monter", to give the focus back after a move. */
  moveUpId?: string;
  /** Id of "Descendre", to give the focus back after a move. */
  moveDownId?: string;
  /** Called with each change of the text. */
  onTextChange?: (text: string) => void;
  /** Called by "Retirer". */
  onRemove?: () => void;
  /** Called by "Monter". */
  onMoveUp?: () => void;
  /** Called by "Descendre". */
  onMoveDown?: () => void;
}

/**
 * One message of the "Créer un fil" dialog, from the Thread mockup: its number, its label, its
 * text and a gauge of its count on X, the signature of the X accounts included for the text of
 * the post, red past the limit. "Monter" and "Descendre" move it with
 * the keyboard as well as the mouse; "Retirer" removes a reply, never the text of the post.
 */
export function ThreadMessageField({
  index = MAIN_MESSAGE_INDEX,
  total = 1,
  text = '',
  signatures,
  textId,
  moveUpId,
  moveDownId,
  onTextChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: ThreadMessageFieldProps) {
  const generatedId = useId();
  const fieldId = textId ?? generatedId;
  const label = getMessageLabel(index);
  const isFirst = index <= MAIN_MESSAGE_INDEX;
  const isLast = index >= total - 1;
  const count = countSignedCharacters({
    text,
    network: THREAD_NETWORK,
    signatures: isFirst ? signatures : undefined,
  });
  const isTooLong = count > NETWORKS[THREAD_NETWORK].characterLimit;

  return (
    <li className={styles.message}>
      <ThreadRail number={index + 1} isMain={isFirst} hasNext={!isLast} />
      <div className={styles.content}>
        <div className={styles.head}>
          <label htmlFor={fieldId} className={styles.label}>
            {label}
          </label>
          <div className={styles.actions}>
            <Button
              id={moveUpId}
              variant="ghost"
              className={styles.action}
              disabled={isFirst}
              aria-label={`${THREAD_TEXTS.moveUp}${THREAD_TEXTS.actionSeparator}${label}`}
              onClick={onMoveUp}
            >
              {THREAD_TEXTS.moveUp}
            </Button>
            <Button
              id={moveDownId}
              variant="ghost"
              className={styles.action}
              disabled={isLast}
              aria-label={`${THREAD_TEXTS.moveDown}${THREAD_TEXTS.actionSeparator}${label}`}
              onClick={onMoveDown}
            >
              {THREAD_TEXTS.moveDown}
            </Button>
            {!isFirst && (
              <Button
                variant="ghost"
                className={styles.action}
                aria-label={`${THREAD_TEXTS.remove}${THREAD_TEXTS.actionSeparator}${label}`}
                onClick={onRemove}
              >
                {THREAD_TEXTS.remove}
              </Button>
            )}
          </div>
        </div>
        <textarea
          id={fieldId}
          rows={THREAD_MESSAGE_ROWS}
          value={text}
          aria-invalid={isTooLong ? true : undefined}
          className={isTooLong ? styles.textAreaInvalid : styles.textArea}
          onChange={(event) => onTextChange?.(event.target.value)}
        />
        <CharMeter count={count} network={THREAD_NETWORK} />
      </div>
    </li>
  );
}
