import { Button, Card, formatCount, NETWORKS } from '@fanal/ui';
import { useId } from 'react';

import { THREAD_TEXTS } from '../../constants/texts';
import { MAIN_MESSAGE_INDEX, THREAD_NETWORK } from '../../constants/thread';
import type { NetworkSignatures } from '../../types';
import { countSignedCharacters } from '../../utils/signature';
import { formatThreadSummary, getMessageLabel, toThreadMessages } from '../../utils/thread';
import { FieldError } from '../FieldError/FieldError';
import { ThreadRail } from '../ThreadRail/ThreadRail';
import * as styles from './ThreadCard.css';

/** Props of {@link ThreadCard}. */
export interface ThreadCardProps {
  /** Text of the post, the first message of the thread. */
  body?: string;
  /** Next messages of the thread, in their order; none for a single post. */
  thread?: readonly string[];
  /** Signatures of the chosen accounts, by network: the first message counts those of X. */
  signatures?: NetworkSignatures;
  /**
   * Whether the post may no longer change: no button, and no card without a thread.
   *
   * @default false
   */
  readOnly?: boolean;
  /** Id of the head of the card, which holds the button: the focus goes there for an error. */
  id?: string;
  /** What the thread lacks to go out, under the card; nothing when blank. */
  error?: string;
  /** Called by "Modifier le fil" or "Créer un fil", to open the "Créer un fil" dialog. */
  onEdit?: () => void;
}

/**
 * "Fil de publications" section of the editor, from the Main mockup: how many messages the thread
 * chains on X, then each message with its rank, its label and its count on X. "Modifier le fil"
 * opens the "Créer un fil" dialog; a single post shows the tip of the mockup and "Créer un fil".
 */
export function ThreadCard({
  body = '',
  thread = [],
  signatures,
  readOnly = false,
  id,
  error,
  onEdit,
}: ThreadCardProps) {
  const errorId = useId();
  const messages = toThreadMessages({ body, thread });
  const hasThread = thread.length > 0;
  const isInvalid = error !== undefined && error.trim() !== '';
  const limit = NETWORKS[THREAD_NETWORK].characterLimit;

  if (readOnly && !hasThread) {
    return null;
  }

  return (
    <Card>
      <div id={id} className={styles.head}>
        <div className={styles.headText}>
          <h2 className={styles.title}>{THREAD_TEXTS.cardTitle}</h2>
          <span className={styles.summary}>{formatThreadSummary(messages.length)}</span>
        </div>
        {!readOnly && (
          <Button aria-describedby={isInvalid ? errorId : undefined} onClick={onEdit}>
            {hasThread ? THREAD_TEXTS.edit : THREAD_TEXTS.create}
          </Button>
        )}
      </div>
      {hasThread && (
        <ol className={styles.messages}>
          {messages.map((text, index) => {
            const count = countSignedCharacters({
              text,
              network: THREAD_NETWORK,
              signatures: index === MAIN_MESSAGE_INDEX ? signatures : undefined,
            });
            const isLast = index === messages.length - 1;
            return (
              // The messages have no id: their rank is what the list shows.
              <li key={index} className={styles.message}>
                <ThreadRail number={index + 1} isMain={index === 0} hasNext={!isLast} />
                <div className={styles.messageText}>
                  <p className={styles.caption}>
                    {getMessageLabel(index)}
                    {THREAD_TEXTS.separator}
                    {formatCount({ count, limit })}
                  </p>
                  <p className={styles.text}>{text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <FieldError id={errorId} message={error} />
    </Card>
  );
}
